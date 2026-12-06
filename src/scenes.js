// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Declared in the
// manifest `scene_actions` and handled here by the same `key`. `fields` arrive
// resolved; the resolved object holds the declared scalar `outputs`. A throw
// fails THIS action only. Never fire a scene event as a consequence of an
// action received here: the scene bound to it would loop.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { pause, powerOff, startCooking, stop } from './devices/airfryer.js';

const logger = createLogger({ name: 'scenes' });

function requireConfigured(config) {
  if (!isConfigured(config)) {
    throw new Error('The Airfryer is not configured yet');
  }
}

export const SCENE_ACTIONS = {
  async start_cooking(gladys, { fields, config }) {
    requireConfigured(config);
    logger.info(`Scene action start_cooking <- ${fields.temperature} °C, ${fields.minutes} min`);
    const status = await startCooking(gladys, config, {
      temperature: fields.temperature,
      minutes: fields.minutes,
    });
    return { cooking: status.cooking };
  },

  async stop_cooking(gladys, { config }) {
    requireConfigured(config);
    logger.info('Scene action stop_cooking');
    const status = await stop(gladys, config);
    return { cooking: status.cooking };
  },

  async pause_cooking(gladys, { config }) {
    requireConfigured(config);
    logger.info('Scene action pause_cooking');
    const status = await pause(gladys, config);
    return { cooking: status.cooking };
  },

  async power_off(gladys, { config }) {
    requireConfigured(config);
    logger.info('Scene action power_off');
    const status = await powerOff(gladys, config);
    return { cooking: status.cooking };
  },
};
