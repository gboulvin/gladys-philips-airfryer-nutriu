// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest defaults.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  host: '',
  client_id: '',
  client_secret: '',
  // Path segment after /di/v1/products/1/: `airfryer` for most models,
  // `venusaf` for the HD9880 and the HD9875 families.
  api_path: 'airfryer',
  // Seconds between two reads of the appliance.
  poll_frequency: 20,
};

const API_PATHS = ['airfryer', 'venusaf'];

/**
 * Merge the user config with the defaults and force the types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    host: String(raw.host ?? '').trim(),
    client_id: String(raw.client_id ?? '').trim(),
    client_secret: String(raw.client_secret ?? '').trim(),
    api_path: API_PATHS.includes(raw.api_path) ? raw.api_path : DEFAULT_CONFIG.api_path,
    poll_frequency: Number.isFinite(poll) ? Math.min(Math.max(poll, 10), 600) : 20,
  };
}

/** True when the credentials needed to reach the appliance are all there. */
export function isConfigured(config) {
  return Boolean(config.host && config.client_id && config.client_secret);
}
