// -----------------------------------------------------------------------------
// Device registry. Each device lives in its own file and exposes:
//   - key, deviceExternalId(gladys, config), buildDevice(gladys, config)
//   - isAvailable(config): false until the user filled in the credentials
//   - onSetValue / startPush / actions / sceneTriggers (optional)
// Every feature carries `name`, `min`, `max`, `read_only` and `has_feedback`
// (Gladys stores them NOT NULL), even a text one (min: 0, max: 0).
// -----------------------------------------------------------------------------

import { airfryer } from './airfryer.js';

export const DEVICE_BLUEPRINTS = [airfryer];

// Every scene trigger key the devices fire: each one must be declared in the
// manifest `scene_triggers`, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);

/** Discovery payload: nothing until the appliance is configured. */
export function buildDiscoveredDevices(gladys, config) {
  return DEVICE_BLUEPRINTS.filter((bp) => bp.isAvailable(config)).map((bp) =>
    bp.buildDevice(gladys, config),
  );
}

/** Find the blueprint owning a device, from its external_id. */
export function findBlueprintByDevice(gladys, device, config) {
  return DEVICE_BLUEPRINTS.find(
    (bp) => bp.isAvailable(config) && bp.deviceExternalId(gladys, config) === device.external_id,
  );
}
