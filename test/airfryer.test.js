import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices, findBlueprintByDevice } from '../src/devices/index.js';
import {
  COOKING_FINISHED_TRIGGER,
  COOKING_STARTED_TRIGGER,
  FEATURE,
  airfryer,
  powerOff,
  refresh,
  resetTransitions,
  setRequestImpl,
  startCooking,
  stop,
} from '../src/devices/airfryer.js';
import { normalizeConfig } from '../src/config.js';
import { CREDENTIALS, fakeAirfryer } from './helpers.js';

const config = normalizeConfig(CREDENTIALS);
let gladys;
let fake;

beforeEach(() => {
  gladys = createFakeGladys();
  fake = fakeAirfryer();
  setRequestImpl(fake.request);
  resetTransitions();
});

const lastState = (feature) =>
  gladys.fake.lastState(airfryer.featureExternalId(gladys, config, feature));

test('nothing is discovered until the appliance is configured', () => {
  assert.deepEqual(buildDiscoveredDevices(gladys, normalizeConfig()), []);
});

test('Gladys accepts the discovery payload, with the columns it needs', async () => {
  const devices = buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  for (const feature of devices[0].features) {
    assert.ok(feature.name && Number.isFinite(feature.min) && Number.isFinite(feature.max));
    assert.ok(feature.min <= feature.max);
    assert.equal(typeof feature.read_only, 'boolean');
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
});

test('the external id follows the client id, not the IP address', () => {
  const same = normalizeConfig({ ...CREDENTIALS, host: '10.9.9.9' });
  assert.equal(airfryer.deviceExternalId(gladys, config), airfryer.deviceExternalId(gladys, same));
  assert.ok(!airfryer.deviceExternalId(gladys, config).includes(CREDENTIALS.client_id));
  const device = { external_id: airfryer.deviceExternalId(gladys, config) };
  assert.equal(findBlueprintByDevice(gladys, device, config), airfryer);
});

test('a read publishes every feature', async () => {
  fake.status = {
    status: 'cooking',
    temp: 182.5,
    disp_time: 540,
    total_time: 900,
    drawer_open: false,
  };
  await refresh(gladys, config);
  assert.equal(lastState(FEATURE.POWER), 1);
  assert.equal(lastState(FEATURE.COOKING), 1);
  assert.equal(lastState(FEATURE.TEMPERATURE), 182.5);
  assert.equal(lastState(FEATURE.REMAINING), 540);
  assert.equal(lastState(FEATURE.DRAWER), 0);
});

test('an appliance asleep or unreachable reads as off, without throwing', async () => {
  fake.down = true;
  const status = await refresh(gladys, config);
  assert.equal(status.state, 'offline');
  assert.equal(lastState(FEATURE.POWER), 0);
});

test('triggers fire on transitions only, and not on the first read', async () => {
  fake.status = { status: 'mainmenu' };
  await refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read');

  fake.status = { status: 'cooking', temp: 180, total_time: 600 };
  await refresh(gladys, config);
  await refresh(gladys, config);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [COOKING_STARTED_TRIGGER],
  );
  assert.equal(gladys.fake.sceneEvents[0].data.duration_minutes, 10);
  assert.equal(gladys.fake.sceneEvents[0].data.device, airfryer.deviceExternalId(gladys, config));

  fake.status = { status: 'pause', temp: 180, total_time: 600 };
  await refresh(gladys, config);
  fake.status = { status: 'cooking', temp: 180, total_time: 600 };
  await refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'a resume is not a new start');

  fake.status = { status: 'finish', temp: 180, total_time: 600 };
  await refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.at(-1).key, COOKING_FINISHED_TRIGGER);
});

test('the power switch wakes and puts the appliance to sleep', async () => {
  fake.status = { status: 'powersave' };
  const feature = { external_id: airfryer.featureExternalId(gladys, config, FEATURE.POWER) };
  await airfryer.onSetValue(gladys, { feature, value: 1, config });
  assert.equal(fake.commands[0].status, 'precook');

  fake.commands.length = 0;
  fake.status = { status: 'cooking' };
  await powerOff(gladys, config);
  assert.deepEqual(
    fake.commands.map((c) => c.status),
    ['pause', 'mainmenu', 'powersave'],
  );
});

test('the cooking switch pauses and resumes; read-only features refuse commands', async () => {
  const feature = { external_id: airfryer.featureExternalId(gladys, config, FEATURE.COOKING) };
  await airfryer.onSetValue(gladys, { feature, value: 0, config });
  await airfryer.onSetValue(gladys, { feature, value: 1, config });
  assert.deepEqual(fake.commands, [{ status: 'pause' }, { status: 'cooking' }]);
  const temp = { external_id: airfryer.featureExternalId(gladys, config, FEATURE.TEMPERATURE) };
  await assert.rejects(
    airfryer.onSetValue(gladys, { feature: temp, value: 1, config }),
    /read only/,
  );
});

test('startCooking wakes, sets the program in seconds, and starts', async () => {
  fake.status = { status: 'standby' };
  await startCooking(gladys, config, { temperature: 180, minutes: 12 });
  assert.deepEqual(fake.commands, [
    { probe_required: false, method: 0, status: 'precook', temp_unit: false },
    { temp: 180, method: 0, probe_required: false, total_time: 720, temp_unit: false },
    { status: 'cooking' },
  ]);
});

test('startCooking refuses values outside the appliance range', async () => {
  await assert.rejects(
    startCooking(gladys, config, { temperature: 400, minutes: 10 }),
    /Temperature/,
  );
  await assert.rejects(startCooking(gladys, config, { temperature: 180, minutes: 0 }), /Duration/);
  assert.equal(fake.commands.length, 0);
});

test('stop pauses a running cook first, then goes back to the menu', async () => {
  fake.status = { status: 'cooking' };
  await stop(gladys, config);
  assert.deepEqual(
    fake.commands.map((c) => c.status),
    ['pause', 'mainmenu'],
  );
});

test('the test_connection action reports the state, or what is missing', async () => {
  const ok = await airfryer.actions.test_connection(gladys, { config });
  assert.match(ok.en, /mainmenu/);
  const missing = await airfryer.actions.test_connection(gladys, { config: normalizeConfig() });
  assert.ok(missing.en && missing.fr && missing.de && missing.es);
});

test('the read loop reads at the configured interval and stops on cleanup', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const stopLoop = airfryer.startPush(gladys, config);
  await new Promise((resolve) => setImmediate(resolve));
  const reads = () => fake.requests.filter((r) => r.method === 'GET').length;
  const first = reads();
  assert.ok(first >= 1, 'reads at once');
  t.mock.timers.tick(20_000);
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(reads() > first, 'reads again after the interval');
  stopLoop();
  const after = reads();
  t.mock.timers.tick(60_000);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(reads(), after, 'stopped');
});
