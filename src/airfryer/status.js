// Normalisation of the raw status the Airfryer returns, whatever the model.

// States the appliance reports in `status`.
export const STATES = {
  PRECOOK: 'precook',
  COOKING: 'cooking',
  PAUSE: 'pause',
  FINISH: 'finish',
  MAIN_MENU: 'mainmenu',
  POWER_SAVE: 'powersave',
  STANDBY: 'standby',
  // Not sent by the appliance: set here when it does not answer (deep sleep).
  OFFLINE: 'offline',
};

const ASLEEP = [STATES.POWER_SAVE, STATES.STANDBY, STATES.OFFLINE];

const number = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);

/**
 * @param {Record<string, unknown>} raw JSON answered by the appliance
 */
export function normalizeStatus(raw) {
  const state = typeof raw.status === 'string' ? raw.status : STATES.STANDBY;
  return {
    state,
    awake: !ASLEEP.includes(state),
    cooking: state === STATES.COOKING,
    // Targeted temperature while setting up, measured one while cooking.
    temperature: number(raw.temp),
    // Seconds. `disp_time` on most models, `cur_time` on the HD9255 family.
    remaining: number(raw.disp_time ?? raw.cur_time),
    total: number(raw.total_time ?? raw.time),
    drawerOpen: raw.drawer_open === true,
  };
}

/** Status of an appliance that does not answer. */
export const OFFLINE_STATUS = normalizeStatus({ status: STATES.OFFLINE });
