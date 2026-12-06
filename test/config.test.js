import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, isConfigured, normalizeConfig } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims, coerces and bounds the user values', () => {
  const config = normalizeConfig({ host: ' 10.0.0.2 ', poll_frequency: '5', api_path: 'venusaf' });
  assert.equal(config.host, '10.0.0.2');
  assert.equal(config.poll_frequency, 10, 'not faster than 10 s');
  assert.equal(config.api_path, 'venusaf');
  assert.equal(normalizeConfig({ poll_frequency: '9999' }).poll_frequency, 600);
  assert.equal(normalizeConfig({ api_path: '../etc' }).api_path, 'airfryer', 'no path injection');
});

test('isConfigured needs the host and both credentials', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(
    isConfigured(normalizeConfig({ host: 'h', client_id: 'a', client_secret: 'b' })),
    true,
  );
});
