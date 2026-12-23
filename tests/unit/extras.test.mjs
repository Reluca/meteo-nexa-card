import test from 'node:test';
import assert from 'node:assert/strict';
import { dayKey, decimalsOf, extraRowValues, headerValues, todayIndex } from '../../src/extras.js';

const days = ['2026-10-19', '2026-10-20', '2026-10-21'].map(day => ({ datetime: `${day}T00:00:00+02:00` }));

test('dayKey keeps the written date of a local midnight and converts other times', () => {
  assert.equal(dayKey('2026-10-19T00:00:00+02:00', 'UTC'), '2026-10-19');
  assert.equal(dayKey('2026-10-19', 'UTC'), '2026-10-19');
  assert.equal(dayKey('2026-10-19T23:30:00Z', 'Europe/Berlin'), '2026-10-20');
  assert.equal(dayKey('nonsense'), undefined);
});

test('todayIndex finds today in a daily forecast', () => {
  assert.equal(todayIndex(days, Date.parse('2026-10-20T12:00:00Z'), 'UTC'), 1);
  assert.equal(todayIndex(days, Date.parse('2026-11-20T12:00:00Z'), 'UTC'), -1);
});

test('extra rows match by date, keep empty days and ignore bad entries', () => {
  const states = { 'sensor.sun': { attributes: { days: [
    { date: '2026-10-19', hours: 6.25 }, { date: '2026-10-21', hours: 'n/a' }, null, { date: 'x', hours: 3 }, { date: '2026-10-20', hours: '' },
  ] } } };
  const values = extraRowValues({ entity: 'sensor.sun', attribute: 'days', value_key: 'hours', decimals: 1 }, states, days, 'UTC',
    (value, decimals) => (decimals === undefined ? String(value) : value.toFixed(decimals)));
  assert.deepEqual(values, ['6.3', null, 'n/a']);
});

test('extra rows survive a missing entity or attribute', () => {
  assert.deepEqual(extraRowValues({ entity: 'sensor.none' }, {}, days, 'UTC'), [null, null, null]);
  assert.deepEqual(extraRowValues({ entity: 'sensor.a', attribute: 'x' }, { 'sensor.a': { attributes: { x: 'text' } } }, days, 'UTC'), [null, null, null]);
});

test('decimals must be a whole number from 0 to 6', () => {
  assert.equal(decimalsOf(2), 2);
  assert.equal(decimalsOf('0'), 0);
  assert.equal(decimalsOf(-1), undefined);
  assert.equal(decimalsOf(1.5), undefined);
  assert.equal(decimalsOf(''), undefined);
  assert.equal(decimalsOf(undefined), undefined);
});

test('header values read states and attributes, with a dash for missing values', () => {
  const states = {
    'sensor.a': { state: '12.345', attributes: { unit_of_measurement: 'kWh', friendly_name: 'A', icon: 'mdi:flash' } },
    'sensor.b': { state: 'unavailable', attributes: {} },
    'sensor.c': { state: 'x', attributes: { level: 'high' } },
  };
  const result = headerValues(['sensor.a', 'sensor.b', { entity: 'sensor.c', attribute: 'level', name: 'C', icon: 'mdi:alert' }, { nothing: 1 }], states,
    (value, decimals) => (decimals === undefined ? String(value) : value.toFixed(decimals)));
  assert.deepEqual(result.map(item => item.text), ['12.345 kWh', '—', 'high']);
  assert.equal(result[0].icon, 'mdi:flash');
  assert.equal(result[2].name, 'C');
});
