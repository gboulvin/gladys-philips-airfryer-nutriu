import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { refresh, resetTransitions, setRequestImpl } from '../src/devices/airfryer.js';
import { AIRFRYER_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { CREDENTIALS, fakeAirfryer } from './helpers.js';

const config = normalizeConfig(CREDENTIALS);
const widget = WIDGETS[AIRFRYER_WIDGET];
let gladys;
let fake;

beforeEach(() => {
  gladys = createFakeGladys();
  fake = fakeAirfryer();
  setRequestImpl(fake.request);
  resetTransitions();
});

const getContent = (cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });

test('the content is rendered exactly as sent', async () => {
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  await refresh(gladys, config);
  assert.deepEqual(validateWidgetContent(await getContent()), []);
});

test('the unconfigured content is valid and tells what to do', async () => {
  const content = await getContent(normalizeConfig());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components[0].text.fr);
});

test('the status row follows the last read, and the tiles are live features', async () => {
  fake.status = { status: 'cooking' };
  await refresh(gladys, config);
  const content = await getContent();
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].value.en, 'Cooking');
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = content.components.filter((c) => c.device_feature);
  assert.ok(tiles.length >= 2);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('the stop button is handled and answers a short toast', async () => {
  fake.status = { status: 'cooking' };
  const buttons = (await getContent()).components.filter((c) => c.type === 'button');
  for (const { action } of buttons) {
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: {},
      settings: {},
      config,
    });
    assert.ok(message.en && message.en.length <= 200);
  }
  assert.equal(fake.status.status, 'mainmenu');
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
