// -----------------------------------------------------------------------------
// Device type: PHILIPS AIRFRYER (one appliance per integration).
//
// Read locally on a timer (startPush): the appliance has no push channel. Each
// read publishes the features, and fires the scene triggers on the TRANSITIONS
// of its state (cooking started / finished), never on every read.
// -----------------------------------------------------------------------------

import { createHash } from 'node:crypto';
import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';
import { createClient } from '../airfryer/client.js';
import { OFFLINE_STATUS, STATES, normalizeStatus } from '../airfryer/status.js';
import { isConfigured } from '../config.js';

const DEVICE_TYPE = 'airfryer';
const logger = createLogger({ name: DEVICE_TYPE });

export const FEATURE = {
  POWER: 'power',
  COOKING: 'cooking',
  TEMPERATURE: 'temperature',
  REMAINING: 'remaining-time',
  DRAWER: 'drawer',
  STATE: 'state',
};

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const COOKING_STARTED_TRIGGER = 'cooking_started';
export const COOKING_FINISHED_TRIGGER = 'cooking_finished';

const MAX_TEMPERATURE = 250;
const MAX_SECONDS = 4 * 3600;

// Injectable transport, so the tests never open a socket.
let requestImpl;
export function setRequestImpl(impl) {
  requestImpl = impl;
  clientCache = null;
}

let clientCache = null;
function getClient(config) {
  const key = JSON.stringify([
    config.host,
    config.client_id,
    config.client_secret,
    config.api_path,
  ]);
  if (clientCache?.key !== key) {
    clientCache = { key, client: createClient(config, { request: requestImpl }) };
  }
  return clientCache.client;
}

// Last state seen, to detect transitions. `null` until the first read, so a
// restart in the middle of a cook fires nothing.
let previousState = null;
export function resetTransitions() {
  previousState = null;
}

/** State of the last read ('offline' before any), for the widget. */
export function lastKnownState() {
  return previousState ?? STATES.OFFLINE;
}

// Called when the state changes, so the widget can be nudged.
let stateListener = () => {};
export function setStateListener(listener) {
  stateListener = listener;
}

// The platform id of the device is derived from the client id the NutriU app
// gives the appliance: stable, unlike its IP address. Hashed so that the
// credential itself is not spread in Gladys.
function platformId(config) {
  return createHash('sha256').update(config.client_id).digest('hex').slice(0, 16);
}

export const airfryer = {
  key: DEVICE_TYPE,
  sceneTriggers: [COOKING_STARTED_TRIGGER, COOKING_FINISHED_TRIGGER],

  isAvailable: isConfigured,

  deviceExternalId(gladys, config) {
    return gladys.externalIds(DEVICE_TYPE, platformId(config)).device;
  },

  featureExternalId(gladys, config, feature) {
    return gladys.externalIds(DEVICE_TYPE, platformId(config)).feature(feature);
  },

  buildDevice(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, platformId(config));
    return {
      name: 'Philips Airfryer',
      external_id: ids.device,
      features: [
        {
          name: 'Power',
          external_id: ids.feature(FEATURE.POWER),
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
        {
          name: 'Cooking',
          external_id: ids.feature(FEATURE.COOKING),
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
        {
          name: 'Temperature',
          external_id: ids.feature(FEATURE.TEMPERATURE),
          category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          min: 0,
          max: MAX_TEMPERATURE,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Remaining time',
          external_id: ids.feature(FEATURE.REMAINING),
          category: DEVICE_FEATURE_CATEGORIES.DURATION,
          type: DEVICE_FEATURE_TYPES.DURATION.INTEGER,
          unit: DEVICE_FEATURE_UNITS.SECONDS,
          min: 0,
          max: MAX_SECONDS,
          read_only: true,
          has_feedback: false,
          keep_history: false,
        },
        {
          name: 'Drawer open',
          external_id: ids.feature(FEATURE.DRAWER),
          category: DEVICE_FEATURE_CATEGORIES.OPENING_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
          min: 0,
          max: 1,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'State',
          external_id: ids.feature(FEATURE.STATE),
          category: DEVICE_FEATURE_CATEGORIES.TEXT,
          type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
          min: 0,
          max: 0,
          read_only: true,
          has_feedback: false,
        },
      ],
    };
  },

  actions: {
    async test_connection(gladys, { config }) {
      logger.info('Action test_connection');
      if (!isConfigured(config)) {
        return {
          en: 'Fill in the host, the client id and the client secret first.',
          fr: "Renseignez d'abord l'adresse, l'identifiant client et le secret client.",
          de: 'Tragen Sie zuerst Adresse, Client-ID und Client-Secret ein.',
          es: 'Indique primero la dirección, el id de cliente y el secreto de cliente.',
        };
      }
      const status = await readStatus(config);
      return {
        en: `Airfryer reached, state: ${status.state}.`,
        fr: `Airfryer joint, état : ${status.state}.`,
        de: `Airfryer erreicht, Status: ${status.state}.`,
        es: `Airfryer alcanzada, estado: ${status.state}.`,
      };
    },
  },

  async onSetValue(gladys, { feature, value, config }) {
    const name = feature.external_id.split(':').pop();
    logger.info(`Command ${name} = ${value}`);
    if (name === FEATURE.POWER) {
      await (value === 1 ? powerOn(gladys, config) : powerOff(gladys, config));
    } else if (name === FEATURE.COOKING) {
      await (value === 1 ? resume(gladys, config) : pause(gladys, config));
    } else {
      throw new Error(`Feature ${name} is read only`);
    }
  },

  // Real-time subscription: a local read at the user's interval.
  startPush(gladys, config) {
    if (!isConfigured(config)) {
      logger.info('Not configured, nothing to read');
      return () => {};
    }
    const tick = () =>
      refresh(gladys, config).catch((err) => logger.error('Read failed', err.message));
    tick();
    const interval = setInterval(tick, config.poll_frequency * 1000);
    return () => clearInterval(interval);
  },
};

async function readStatus(config) {
  return normalizeStatus(await getClient(config).getStatus());
}

/**
 * Read the appliance, publish its features and fire the transition triggers.
 * An appliance that does not answer is "offline" (it sleeps after a while):
 * not an error worth throwing at the scheduler.
 * @returns {Promise<ReturnType<typeof normalizeStatus>>}
 */
export async function refresh(gladys, config) {
  let status;
  try {
    status = await readStatus(config);
  } catch (err) {
    logger.warn(`Airfryer unreachable: ${err.message}`);
    status = OFFLINE_STATUS;
  }
  await publish(gladys, config, status);
  return status;
}

async function publish(gladys, config, status) {
  const id = (feature) => airfryer.featureExternalId(gladys, config, feature);
  await gladys.publishChangedStates(
    [
      { device_feature_external_id: id(FEATURE.POWER), state: status.awake ? 1 : 0 },
      { device_feature_external_id: id(FEATURE.COOKING), state: status.cooking ? 1 : 0 },
      { device_feature_external_id: id(FEATURE.TEMPERATURE), state: status.temperature },
      { device_feature_external_id: id(FEATURE.REMAINING), state: status.remaining },
      { device_feature_external_id: id(FEATURE.DRAWER), state: status.drawerOpen ? 1 : 0 },
    ],
    { heartbeat: 30 * 60 * 1000 },
  );
  await gladys.publishState(id(FEATURE.STATE), { text: status.state });

  const before = previousState;
  previousState = status.state;
  if (before === status.state) return;
  stateListener(status.state);
  if (before === null) return;
  const data = {
    device: airfryer.deviceExternalId(gladys, config),
    temperature: status.temperature,
    duration_minutes: Math.round(status.total / 60),
  };
  // One event per transition: the core admits 300 events a minute.
  if (status.state === STATES.COOKING && before !== STATES.PAUSE) {
    await gladys.publishSceneEvent(COOKING_STARTED_TRIGGER, data);
  } else if (status.state === STATES.FINISH) {
    await gladys.publishSceneEvent(COOKING_FINISHED_TRIGGER, data);
  }
}

// --- Commands ----------------------------------------------------------------

async function send(gladys, config, ...commands) {
  const client = getClient(config);
  for (const command of commands) {
    await client.sendCommand(command);
  }
  return refresh(gladys, config);
}

const WAKE_UP = { probe_required: false, method: 0, status: STATES.PRECOOK, temp_unit: false };

export async function powerOn(gladys, config) {
  const current = await readStatus(config);
  return current.awake ? current : send(gladys, config, WAKE_UP);
}

export async function powerOff(gladys, config) {
  const current = await readStatus(config);
  const steps = [];
  if (current.cooking) steps.push({ status: STATES.PAUSE });
  if (current.awake && current.state !== STATES.MAIN_MENU) steps.push({ status: STATES.MAIN_MENU });
  if (current.awake) steps.push({ status: STATES.POWER_SAVE });
  return steps.length > 0 ? send(gladys, config, ...steps) : current;
}

export const pause = (gladys, config) => send(gladys, config, { status: STATES.PAUSE });
export const resume = (gladys, config) => send(gladys, config, { status: STATES.COOKING });

/** Stop the program and go back to the main menu. */
export async function stop(gladys, config) {
  const current = await readStatus(config);
  const steps = current.cooking ? [{ status: STATES.PAUSE }] : [];
  return send(gladys, config, ...steps, { status: STATES.MAIN_MENU });
}

/**
 * Set a program up and start it.
 * @param {number} temperature °C
 * @param {number} minutes
 */
export async function startCooking(gladys, config, { temperature, minutes }) {
  const temp = Math.round(Number(temperature));
  const duration = Math.round(Number(minutes));
  if (!(temp >= 40 && temp <= MAX_TEMPERATURE)) {
    throw new Error(`Temperature must be between 40 and ${MAX_TEMPERATURE} °C`);
  }
  if (!(duration >= 1 && duration <= MAX_SECONDS / 60)) {
    throw new Error(`Duration must be between 1 and ${MAX_SECONDS / 60} minutes`);
  }
  const current = await readStatus(config);
  const steps = current.awake ? [] : [WAKE_UP];
  steps.push(
    { temp, method: 0, probe_required: false, total_time: duration * 60, temp_unit: false },
    { status: STATES.COOKING },
  );
  return send(gladys, config, ...steps);
}
