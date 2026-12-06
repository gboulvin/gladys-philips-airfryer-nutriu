// -----------------------------------------------------------------------------
// Local client of the Philips connected Airfryers (the NutriU / HomeID models).
//
// The Airfryer answers on its own HTTPS server (self-signed certificate) and
// authenticates each session with a challenge: the first request gets a 401 and
// a `WWW-Authenticate: PHILIPS-Condor <challenge>` header, and the client
// answers with `Authorization: PHILIPS-Condor <token>`, where the token is
// derived from the challenge and the device credentials (client id + secret,
// base64 strings the NutriU app stores for the appliance). The credentials
// themselves never travel on the network, and are never logged.
//
// The transport (`request`) is injectable so the tests never touch the network.
// -----------------------------------------------------------------------------

import { createHash } from 'node:crypto';
import https from 'node:https';

const CHALLENGE_PREFIX = 'PHILIPS-Condor ';
const REQUEST_TIMEOUT_MS = 10_000;

// The appliance presents a self-signed certificate: it is on the home network,
// and pinning is impossible since every unit has its own.
const agent = new https.Agent({ rejectUnauthorized: false, keepAlive: true });

/**
 * Compute the Authorization token answering a challenge.
 * @param {string} challenge value following `PHILIPS-Condor ` in the 401
 * @param {string} clientId base64
 * @param {string} clientSecret base64
 */
export function computeToken(challenge, clientId, clientSecret) {
  const id = Buffer.from(clientId, 'base64');
  const digest = createHash('sha256')
    .update(
      Buffer.concat([Buffer.from(challenge, 'base64'), id, Buffer.from(clientSecret, 'base64')]),
    )
    .digest();
  return Buffer.concat([id, digest]).toString('base64');
}

/**
 * Default transport: one HTTPS request to the appliance.
 * @returns {Promise<{ status: number, headers: object, body: string }>}
 */
export function httpsRequest({ host, method, path, headers, body }) {
  return new Promise((resolve, reject) => {
    const req = https.request(
      { host, path, method, headers, agent, timeout: REQUEST_TIMEOUT_MS },
      (res) => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
      },
    );
    req.on('timeout', () => req.destroy(new Error('The Airfryer did not answer in time')));
    req.on('error', reject);
    if (body !== undefined) req.write(body);
    req.end();
  });
}

/**
 * Create a client bound to one appliance.
 * @param {{ host: string, client_id: string, client_secret: string, api_path: string }} config
 * @param {{ request?: typeof httpsRequest }} [options]
 */
export function createClient(config, { request = httpsRequest } = {}) {
  let token = null;

  const call = (method, payload) =>
    request({
      host: config.host,
      method,
      path: `/di/v1/products/1/${config.api_path}`,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: CHALLENGE_PREFIX + token } : {}),
      },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });

  async function send(method, payload) {
    if (!config.host || !config.client_id || !config.client_secret) {
      throw new Error('Host, client id and client secret are required');
    }
    let res = await call(method, payload);
    if (res.status === 401) {
      const header = String(res.headers['www-authenticate'] ?? '');
      if (!header.startsWith(CHALLENGE_PREFIX)) {
        throw new Error('The Airfryer sent no authentication challenge');
      }
      token = computeToken(
        header.slice(CHALLENGE_PREFIX.length),
        config.client_id,
        config.client_secret,
      );
      res = await call(method, payload);
    }
    if (res.status === 401 || res.status === 403) {
      token = null;
      throw new Error('The Airfryer refused the credentials');
    }
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`The Airfryer answered HTTP ${res.status}`);
    }
    return res.body ? JSON.parse(res.body) : {};
  }

  return {
    getStatus: () => send('GET'),
    sendCommand: (command) => send('PUT', command),
  };
}
