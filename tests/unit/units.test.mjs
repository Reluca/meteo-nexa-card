import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  beaufortColor, beaufortFromKmh, bearingToDegrees, comfortColor, compassIndex, convertPressure, convertSpeed,
  speedToKmh, windArrowIcon,
} from '../../src/units.js';

test('convertSpeed converts between km/h, m/s, mph, kn and Bft', () => {
  assert.equal(convertSpeed(36, 'km/h', 'm/s'), 10);
  assert.equal(convertSpeed(10, 'm/s', 'km/h'), 36);
  assert.equal(convertSpeed(10, 'mph', 'km/h'), 16);
  assert.equal(convertSpeed(10, 'kn', 'km/h'), 19);
  assert.equal(convertSpeed(25, 'km/h', 'Bft'), 4);
  assert.equal(convertSpeed(12.4, 'km/h', 'km/h'), 12);
  assert.equal(convertSpeed(12.4, 'km/h', undefined), 12);
});

test('convertSpeed returns undefined for missing or invalid values', () => {
  assert.equal(convertSpeed(undefined, 'km/h', 'm/s'), undefined);
  assert.equal(convertSpeed('', 'km/h', 'm/s'), undefined);
  assert.equal(convertSpeed('abc', 'km/h', 'm/s'), undefined);
  assert.equal(convertSpeed(5, 'unknown', 'Bft'), undefined);
  assert.equal(speedToKmh(5, 'unknown'), undefined);
});

test('Beaufort scale limits', () => {
  assert.equal(beaufortFromKmh(0), 0);
  assert.equal(beaufortFromKmh(1), 1);
  assert.equal(beaufortFromKmh(61.9), 7);
  assert.equal(beaufortFromKmh(62), 8);
  assert.equal(beaufortFromKmh(200), 12);
  assert.equal(beaufortFromKmh(NaN), undefined);
  assert.equal(beaufortColor(10), '');
  assert.notEqual(beaufortColor(70), '');
});

test('convertPressure keeps and converts units', () => {
  assert.equal(convertPressure(1013.4, 'hPa', 'hPa'), 1013);
  assert.equal(convertPressure(1013, 'hPa', 'mmHg'), 760);
  assert.equal(convertPressure(760, 'mmHg', 'hPa'), 1013);
  assert.equal(convertPressure(1013, 'hPa', 'inHg'), 29.91);
  assert.equal(convertPressure(29.92, 'inHg', 'hPa'), 1013);
  assert.equal(convertPressure(101300, 'Pa', 'hPa'), 1013);
  assert.equal(convertPressure(undefined, 'hPa', 'hPa'), undefined);
});

test('wind arrows and compass names cover all 16 directions, including WNW and NNW', () => {
  const names = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  names.forEach((name, index) => {
    assert.equal(bearingToDegrees(name), index * 22.5, name);
    assert.equal(compassIndex(name), index, name);
    assert.ok(windArrowIcon(name), name);
  });
  // wind from W blows to the east: arrow points right
  assert.equal(windArrowIcon('W'), 'arrow-right');
  assert.equal(windArrowIcon('WNW'), 'arrow-bottom-right');
  assert.equal(windArrowIcon('NNW'), 'arrow-down'); // 337.5 degrees: boundary, rounds to the N sector
  assert.equal(windArrowIcon(0), 'arrow-down');
  assert.equal(windArrowIcon(360), 'arrow-down');
  assert.equal(windArrowIcon(-90), 'arrow-right');
  assert.equal(windArrowIcon('225'), 'arrow-top-right');
});

test('invalid bearings give no icon', () => {
  assert.equal(windArrowIcon(undefined), undefined);
  assert.equal(windArrowIcon(''), undefined);
  assert.equal(windArrowIcon('x'), undefined);
  assert.equal(compassIndex(null), undefined);
});

test('comfort colours follow six steps and handle Fahrenheit', () => {
  const colours = [-5, 5, 12, 20, 26, 35].map(value => comfortColor(value));
  assert.equal(new Set(colours).size, 6);
  assert.equal(comfortColor(32, '°F'), comfortColor(0.5, '°C'));
  assert.equal(comfortColor(0), comfortColor(5));
  assert.ok(comfortColor(NaN));
});
