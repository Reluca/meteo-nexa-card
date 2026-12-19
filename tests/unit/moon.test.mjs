import test from 'node:test';
import assert from 'node:assert/strict';
import { moonPhase, nextMoonEvents, phaseFromSensor } from '../../src/moon.js';

// Reference times (UTC) from published almanac tables.
const NEW = ['2000-01-06T18:14:00Z', '2024-01-11T11:57:00Z'];
const FULL = ['2024-01-25T17:54:00Z', '2025-12-04T23:14:00Z', '2026-01-03T10:03:00Z'];
const MINUTES = 30;

test('new and full moon times match the almanac to within 30 minutes', () => {
  for (const time of NEW) {
    const before = new Date(Date.parse(time) - 5 * 86400000);
    assert.ok(Math.abs(nextMoonEvents(before).new - Date.parse(time)) < MINUTES * 60000, time);
  }
  for (const time of FULL) {
    const before = new Date(Date.parse(time) - 5 * 86400000);
    assert.ok(Math.abs(nextMoonEvents(before).full - Date.parse(time)) < MINUTES * 60000, time);
  }
});

test('phase and illumination at new, full and quarter moon', () => {
  assert.deepEqual([moonPhase(new Date('2024-01-11T12:00:00Z')).phase, moonPhase(new Date('2024-01-11T12:00:00Z')).illumination], [0, 0]);
  const full = moonPhase(new Date('2024-01-25T18:00:00Z'));
  assert.equal(full.phase, 4);
  assert.equal(full.illumination, 100);
  assert.equal(moonPhase(new Date('2024-01-18T03:53:00Z')).phase, 2);
  assert.equal(moonPhase(new Date('2024-02-02T23:18:00Z')).phase, 6);
  assert.ok(Math.abs(moonPhase(new Date('2024-01-18T03:53:00Z')).illumination - 50) <= 3);
});

test('one day around a main phase stays within one day of the name', () => {
  assert.equal(moonPhase(new Date('2024-01-26T12:00:00Z')).phase, 4);
  assert.equal(moonPhase(new Date('2024-01-24T12:00:00Z')).phase, 3);
  assert.equal(moonPhase(new Date('2024-01-11T20:00:00Z')).phase, 0);
  assert.equal(moonPhase(new Date('2024-01-14T12:00:00Z')).phase, 1);
});

test('cycle covers every phase in order and the next events are in the future', () => {
  const seen = [];
  for (let day = 0; day < 30; day += 1) {
    const { phase } = moonPhase(new Date(Date.parse('2024-01-11T12:00:00Z') + day * 86400000));
    if (seen.at(-1) !== phase) seen.push(phase);
  }
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 6, 7, 0]);
  const now = new Date('2026-12-19T12:00:00Z');
  const events = nextMoonEvents(now);
  assert.ok(events.full > now && events.new > now);
  assert.ok(events.full - now < 30 * 86400000 && events.new - now < 30 * 86400000);
});

test('sensor states of the Moon integration map to phases', () => {
  assert.equal(phaseFromSensor('new_moon'), 0);
  assert.equal(phaseFromSensor('full_moon'), 4);
  assert.equal(phaseFromSensor('waning_crescent'), 7);
  assert.equal(phaseFromSensor('unknown'), undefined);
});
