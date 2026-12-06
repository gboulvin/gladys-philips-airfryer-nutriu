// Fake Airfryer for the tests: a scripted transport, never the network.
import { createHash } from 'node:crypto';
import { computeToken } from '../src/airfryer/client.js';

export const CREDENTIALS = {
  host: '192.168.1.50',
  client_id: Buffer.from('client-id-0001').toString('base64'),
  client_secret: Buffer.from('s3cret').toString('base64'),
  api_path: 'airfryer',
  poll_frequency: 20,
};
export const CHALLENGE = Buffer.from('challenge').toString('base64');

/**
 * A transport emulating the appliance: 401 + challenge without the right
 * token, then answers `state.status` and records the PUT commands.
 */
export function fakeAirfryer(initial = { status: 'mainmenu', temp: 0 }) {
  const fake = {
    status: { ...initial },
    commands: [],
    requests: [],
    down: false,
    async request(req) {
      fake.requests.push(req);
      if (fake.down) throw new Error('connect EHOSTUNREACH');
      const expected = `PHILIPS-Condor ${computeToken(CHALLENGE, CREDENTIALS.client_id, CREDENTIALS.client_secret)}`;
      if (req.headers.Authorization !== expected) {
        return {
          status: 401,
          headers: { 'www-authenticate': `PHILIPS-Condor ${CHALLENGE}` },
          body: '',
        };
      }
      if (req.method === 'PUT') {
        const command = JSON.parse(req.body);
        fake.commands.push(command);
        Object.assign(fake.status, command);
        return { status: 200, headers: {}, body: JSON.stringify(fake.status) };
      }
      return { status: 200, headers: {}, body: JSON.stringify(fake.status) };
    },
  };
  return fake;
}

export const sha = (value) => createHash('sha256').update(value).digest('hex');
