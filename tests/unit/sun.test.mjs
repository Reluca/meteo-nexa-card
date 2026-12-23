import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSun, coordinate, sunElevation } from '../../src/sun.js';

const minutes = (iso, reference) => Math.abs(Date.parse(iso) - Date.parse(reference)) / 60000;

test('sunrise and sunset in summer (Berlin position) are within three minutes of the published times', () => {
  const sun = computeSun(52.52, 13.405, Date.parse('2026-06-21T00:00:00Z'));
  assert.ok(minutes(sun.attributes.next_rising, '2026-06-21T02:43:00Z') <= 3, sun.attributes.next_rising);
  assert.ok(minutes(sun.attributes.next_setting, '2026-06-21T19:33:00Z') <= 3, sun.attributes.next_setting);
  assert.equal(sun.state, 'below_horizon');
});

test('sunrise and sunset in winter', () => {
  const sun = computeSun(52.52, 13.405, Date.parse('2026-12-21T00:00:00Z'));
  assert.ok(minutes(sun.attributes.next_rising, '2026-12-21T07:16:00Z') <= 3, sun.attributes.next_rising);
  assert.ok(minutes(sun.attributes.next_setting, '2026-12-21T14:55:00Z') <= 3, sun.attributes.next_setting);
});

test('state follows the elevation and the next event comes after "now"', () => {
  const noon = Date.parse('2026-06-21T11:00:00Z');
  const sun = computeSun(52.52, 13.405, noon);
  assert.equal(sun.state, 'above_horizon');
  assert.ok(sun.attributes.elevation > 55);
  assert.ok(Date.parse(sun.attributes.next_setting) > noon);
  assert.ok(Date.parse(sun.attributes.next_rising) > Date.parse(sun.attributes.next_setting));
});

test('southern hemisphere and polar day or night', () => {
  const sydney = computeSun(-33.87, 151.21, Date.parse('2026-12-21T12:00:00Z'));
  assert.ok(sydney.attributes.next_rising && sydney.attributes.next_setting);
  const polarDay = computeSun(69.65, 18.96, Date.parse('2026-06-21T00:00:00Z'));
  assert.equal(polarDay.state, 'above_horizon');
  assert.equal(polarDay.attributes.next_setting, undefined);
  const polarNight = computeSun(69.65, 18.96, Date.parse('2026-12-21T12:00:00Z'));
  assert.equal(polarNight.state, 'below_horizon');
  assert.equal(polarNight.attributes.next_rising, undefined);
});

test('elevation at solar noon on the equator at the equinox is close to 90 degrees', () => {
  assert.ok(sunElevation(0, 0, Date.parse('2026-03-20T12:00:00Z')) > 87);
});

test('coordinate accepts numbers and numeric strings in range only', () => {
  assert.equal(coordinate('52.5', 90), 52.5);
  assert.equal(coordinate(-13.4, 180), -13.4);
  assert.equal(coordinate(95, 90), undefined);
  assert.equal(coordinate('', 90), undefined);
  assert.equal(coordinate(undefined, 90), undefined);
  assert.equal(coordinate('abc', 90), undefined);
});
