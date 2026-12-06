import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeToken, createClient } from '../src/airfryer/client.js';
import { CHALLENGE, CREDENTIALS, fakeAirfryer, sha } from './helpers.js';

test('the token is the client id followed by sha256(challenge + id + secret)', () => {
  const token = Buffer.from(
    computeToken(CHALLENGE, CREDENTIALS.client_id, CREDENTIALS.client_secret),
    'base64',
  );
  const id = Buffer.from(CREDENTIALS.client_id, 'base64');
  assert.deepEqual(token.subarray(0, id.length), id);
  const expected = sha(
    Buffer.concat([
      Buffer.from(CHALLENGE, 'base64'),
      id,
      Buffer.from(CREDENTIALS.client_secret, 'base64'),
    ]),
  );
  assert.equal(token.subarray(id.length).toString('hex'), expected);
});

test('the client answers the 401 challenge, then reads and commands', async () => {
  const fake = fakeAirfryer({ status: 'standby' });
  const client = createClient(CREDENTIALS, { request: fake.request });
  assert.deepEqual(await client.getStatus(), { status: 'standby' });
  assert.equal(fake.requests[0].headers.Authorization, undefined, 'first call is anonymous');
  assert.equal(fake.requests[0].path, '/di/v1/products/1/airfryer');
  await client.sendCommand({ status: 'cooking' });
  assert.deepEqual(fake.commands, [{ status: 'cooking' }]);
});

test('wrong credentials are refused with a clear error, and never echoed', async () => {
  const fake = fakeAirfryer();
  const client = createClient(
    { ...CREDENTIALS, client_secret: 'd3Jvbmc=' },
    { request: fake.request },
  );
  await assert.rejects(client.getStatus(), (err) => {
    assert.match(err.message, /refused the credentials/);
    assert.ok(!err.message.includes('d3Jvbmc='));
    return true;
  });
});

test('an incomplete configuration fails before any request', async () => {
  const fake = fakeAirfryer();
  const client = createClient({ ...CREDENTIALS, host: '' }, { request: fake.request });
  await assert.rejects(client.getStatus(), /required/);
  assert.equal(fake.requests.length, 0);
});
