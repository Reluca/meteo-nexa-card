import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeHints } from '../../src/hints.js';

const NOW = Date.parse('2026-12-18T12:00:00Z');
const hour = (offset, extra = {}) => ({
  datetime: new Date(NOW + offset * 3600000).toISOString(), temperature: 10, precipitation: 0,
  condition: 'cloudy', wind_speed: 10, ...extra,
});
const ids = hints => hints.map(hint => hint.id);

test('rain start is announced with its time', () => {
  const hourly = [hour(0), hour(1), hour(2, { precipitation: 1.5, condition: 'rainy' }), hour(3)];
  const hints = computeHints({ hourly, now: NOW });
  assert.deepEqual(ids(hints), ['hintRainStarts']);
  assert.equal(hints[0].params.time, NOW + 2 * 3600000);
});

test('rain end is announced when it rains now', () => {
  const hourly = [hour(0, { precipitation: 2 }), hour(1, { precipitation: 1 }), hour(2), hour(3)];
  const hints = computeHints({ hourly, now: NOW });
  assert.deepEqual(ids(hints), ['hintRainEnds']);
  assert.equal(hints[0].params.time, NOW + 2 * 3600000);
});

test('snow is reported as snow and tiny amounts are ignored', () => {
  assert.deepEqual(ids(computeHints({ hourly: [hour(0), hour(1, { condition: 'snowy' })], now: NOW })), ['hintSnowStarts']);
  assert.deepEqual(ids(computeHints({ hourly: [hour(0), hour(1, { precipitation: 0.05 })], now: NOW })), []);
});

test('rain beyond the look-ahead window is ignored', () => {
  const hourly = [hour(0), hour(20, { precipitation: 3 })];
  assert.deepEqual(ids(computeHints({ hourly, now: NOW })), []);
  assert.deepEqual(ids(computeHints({ hourly, now: NOW, options: { rain_lookahead_hours: 24 } })), ['hintRainStarts']);
});

test('temperature drop and rise within three hours', () => {
  const drop = [hour(0, { temperature: 14 }), hour(1, { temperature: 12 }), hour(2, { temperature: 8 }), hour(5, { temperature: 0 })];
  const hint = computeHints({ hourly: drop, now: NOW }).find(item => item.id === 'hintTempDrop');
  assert.deepEqual(hint.params, { delta: 6, hours: 3 });
  const rise = [hour(0, { temperature: 2 }), hour(2, { temperature: 8 })];
  assert.ok(computeHints({ hourly: rise, now: NOW }).some(item => item.id === 'hintTempRise'));
  const small = [hour(0, { temperature: 10 }), hour(2, { temperature: 8 })];
  assert.ok(!computeHints({ hourly: small, now: NOW }).some(item => item.id.startsWith('hintTemp')));
  assert.ok(computeHints({ hourly: small, now: NOW, options: { temperature_drop: 2 } }).some(item => item.id === 'hintTempDrop'));
});

test('gusts above the limit are reported in km/h, also for other source units', () => {
  const kmh = [hour(0), hour(1, { wind_gust_speed: 66 })];
  const hint = computeHints({ hourly: kmh, now: NOW }).find(item => item.id === 'hintGusts');
  assert.equal(hint.params.kmh, 66);
  const ms = [hour(0), hour(1, { wind_gust_speed: 20 })];
  assert.equal(computeHints({ hourly: ms, now: NOW, speedUnit: 'm/s' }).find(item => item.id === 'hintGusts').params.kmh, 72);
  assert.ok(!computeHints({ hourly: [hour(0, { wind_gust_speed: 30 })], now: NOW }).some(item => item.id === 'hintGusts'));
});

test('sunset and sunrise hints', () => {
  const sunset = { attributes: { next_rising: new Date(NOW + 20 * 3600000).toISOString(), next_setting: new Date(NOW + 3 * 3600000).toISOString() } };
  assert.deepEqual(ids(computeHints({ hourly: [], now: NOW, sun: sunset })), ['hintSunset']);
  const night = { attributes: { next_rising: new Date(NOW + 2 * 3600000).toISOString(), next_setting: new Date(NOW + 12 * 3600000).toISOString() } };
  assert.deepEqual(ids(computeHints({ hourly: [], now: NOW, sun: night })), ['hintSunrise']);
  const far = { attributes: { next_rising: new Date(NOW + 20 * 3600000).toISOString(), next_setting: new Date(NOW + 9 * 3600000).toISOString() } };
  assert.deepEqual(ids(computeHints({ hourly: [], now: NOW, sun: far })), []);
});

test('no data gives no hints and bad items are skipped', () => {
  assert.deepEqual(computeHints({}), []);
  assert.deepEqual(computeHints({ hourly: [{ datetime: 'x' }, { temperature: 5 }], now: NOW }), []);
});
