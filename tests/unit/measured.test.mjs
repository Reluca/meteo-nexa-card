import test from 'node:test';
import assert from 'node:assert/strict';
import { convertTemperature, currentSlot, measuredDeviation } from '../../src/measured.js';

const now = Date.parse('2026-12-19T12:20:00Z');
const items = [
  { datetime: '2026-12-19T11:00:00Z', temperature: 12 },
  { datetime: '2026-12-19T12:00:00Z', temperature: 13 },
  { datetime: '2026-12-19T13:00:00Z', temperature: 14 },
];

test('picks the slot closest to now and none when too far away', () => {
  assert.equal(currentSlot(items, now).temperature, 13);
  assert.equal(currentSlot(items, Date.parse('2026-12-19T16:00:00Z')), null);
  assert.equal(currentSlot([], now), null);
  assert.equal(currentSlot([{ datetime: '2026-12-19T12:00:00Z' }], now), null);
});

test('deviation of measured value against the forecast', () => {
  assert.deepEqual(measuredDeviation({ state: '14.2', unit: '°C', entityUnit: '°C', items, now }), { measured: 14.2, forecast: 13, delta: 1.2 });
  assert.deepEqual(measuredDeviation({ state: '11.5', unit: '°C', entityUnit: '°C', items, now }), { measured: 11.5, forecast: 13, delta: -1.5 });
});

test('Fahrenheit sensor is converted to the unit of the entity', () => {
  assert.equal(convertTemperature(57.56, '°F', '°C'), (57.56 - 32) * 5 / 9);
  const result = measuredDeviation({ state: '57.56', unit: '°F', entityUnit: '°C', items, now });
  assert.equal(result.measured, 14.2);
  assert.equal(result.delta, 1.2);
  assert.equal(convertTemperature(20, '°C', '°C'), 20);
});

test('unavailable or non-numeric sensor gives null', () => {
  for (const state of ['unavailable', 'unknown', 'abc', '', undefined]) {
    assert.equal(measuredDeviation({ state, unit: '°C', entityUnit: '°C', items, now }), null);
  }
});
