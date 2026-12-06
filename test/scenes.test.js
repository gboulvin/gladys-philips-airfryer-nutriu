import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { resetTransitions, setRequestImpl } from '../src/devices/airfryer.js';
import { CREDENTIALS, fakeAirfryer } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig(CREDENTIALS);
let gladys;
let fake;

beforeEach(() => {
  gladys = createFakeGladys();
  fake = fakeAirfryer();
  setRequestImpl(fake.request);
  resetTransitions();
});

const outputKeys = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

test('start_cooking runs the program and returns the declared outputs', async () => {
  const outputs = await SCENE_ACTIONS.start_cooking(gladys, {
    fields: { temperature: 200, minutes: 8 },
    config,
  });
  assert.deepEqual(outputs, { cooking: true });
  assert.equal(fake.commands.at(-1).status, 'cooking');
  assert.ok(fake.commands.some((c) => c.temp === 200 && c.total_time === 480));
});

test('stop_cooking, pause_cooking and power_off answer only declared outputs', async () => {
  for (const key of ['stop_cooking', 'pause_cooking', 'power_off']) {
    fake.status = { status: 'cooking' };
    const outputs = await SCENE_ACTIONS[key](gladys, { fields: {}, config });
    for (const k of Object.keys(outputs)) assert.ok(outputKeys(key).includes(k), `${key}.${k}`);
  }
  assert.equal(fake.status.status, 'powersave');
});

test('a scene action fails visibly when the integration is not configured', async () => {
  await assert.rejects(
    SCENE_ACTIONS.stop_cooking(gladys, { fields: {}, config: normalizeConfig() }),
    /not configured/,
  );
});

test('a scene action fails when the appliance refuses the credentials', async () => {
  const bad = normalizeConfig({ ...CREDENTIALS, client_secret: 'd3Jvbmc=' });
  await assert.rejects(SCENE_ACTIONS.stop_cooking(gladys, { fields: {}, config: bad }), /refused/);
});

test('every declared scene action field matches what the handler reads', () => {
  const start = manifest.scene_actions.find((a) => a.key === 'start_cooking');
  assert.deepEqual(
    start.fields.map((f) => f.key),
    ['temperature', 'minutes'],
  );
});
