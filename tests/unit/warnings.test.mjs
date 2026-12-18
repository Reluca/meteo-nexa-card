import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseWarnings } from '../../src/warnings.js';

test('numbered warning attributes (DWD style) are read and sorted by level', () => {
  const states = { 'sensor.dwd': { state: '2', attributes: {
    warning_count: 2,
    warning_1_name: 'Frost', warning_1_level: 1, warning_1_start: '2026-12-18T20:00:00+00:00', warning_1_end: '2026-12-19T08:00:00+00:00',
    warning_2_name: 'Storm', warning_2_level: 3, warning_2_headline: 'Official storm warning', warning_2_description: 'Gusts',
  } } };
  const result = parseWarnings(states, ['sensor.dwd']);
  assert.deepEqual(result.map(item => [item.title, item.level]), [['Official storm warning', 3], ['Frost', 1]]);
  assert.equal(result[1].end, '2026-12-19T08:00:00+00:00');
  assert.equal(result[0].description, 'Gusts');
});

test('a single generic warning entity is supported', () => {
  const states = {
    'sensor.a': { state: '3', attributes: { headline: 'Heavy rain' } },
    'binary_sensor.b': { state: 'on', attributes: { friendly_name: 'Ice', severity: 'moderate' } },
  };
  const result = parseWarnings(states, ['sensor.a', 'binary_sensor.b']);
  assert.deepEqual(result.map(item => [item.title, item.level]), [['Heavy rain', 3], ['Ice', 2]]);
});

test('inactive, unavailable and missing entities are ignored; duplicates removed', () => {
  const states = {
    'sensor.off': { state: '0', attributes: {} },
    'sensor.na': { state: 'unavailable', attributes: {} },
    'binary_sensor.x': { state: 'off', attributes: {} },
    'sensor.dup1': { state: '1', attributes: { headline: 'Wind' } },
    'sensor.dup2': { state: '1', attributes: { headline: 'Wind' } },
  };
  assert.equal(parseWarnings(states, ['sensor.off', 'sensor.na', 'binary_sensor.x', 'sensor.missing', 'sensor.dup1', 'sensor.dup2']).length, 1);
  assert.deepEqual(parseWarnings(undefined, ['sensor.a']), []);
  assert.deepEqual(parseWarnings(states, undefined), []);
});

test('levels are capped at 4 and named levels map to numbers', () => {
  const states = { 'sensor.a': { state: '9', attributes: { headline: 'Big' } }, 'sensor.b': { state: 'unknown_state', attributes: { headline: 'Red', severity: 'red' } } };
  const result = parseWarnings(states, ['sensor.a', 'sensor.b']);
  assert.equal(result[0].level, 4);
  assert.equal(result[1].level, 3);
});
