import test from 'node:test';
import assert from 'node:assert/strict';
import { aqiLevel, readAir } from '../../src/air.js';

test('European levels at the boundaries', () => {
  const keys = value => aqiLevel(value, 'eu').key;
  assert.equal(keys(0), 'aqiGood');
  assert.equal(keys(20), 'aqiGood');
  assert.equal(keys(21), 'aqiFair');
  assert.equal(keys(40), 'aqiFair');
  assert.equal(keys(60), 'aqiModerate');
  assert.equal(keys(80), 'aqiPoor');
  assert.equal(keys(100), 'aqiVeryPoor');
  assert.equal(keys(101), 'aqiExtremelyPoor');
});

test('US levels at the boundaries', () => {
  const keys = value => aqiLevel(value, 'us').key;
  assert.equal(keys(50), 'aqiGood');
  assert.equal(keys(51), 'aqiModerate');
  assert.equal(keys(101), 'aqiSensitive');
  assert.equal(keys(151), 'aqiUnhealthy');
  assert.equal(keys(201), 'aqiVeryUnhealthy');
  assert.equal(keys(301), 'aqiHazardous');
});

test('nothing configured returns null', () => {
  assert.equal(readAir({}, {}), null);
});

test('air_quality entity: state is the index, attributes are the details', () => {
  const states = { 'air_quality.home': { state: '37', attributes: { particulate_matter_2_5: 13.5, particulate_matter_10: 14.9, ozone: 60 } } };
  const air = readAir(states, { air_quality: 'air_quality.home' });
  assert.equal(air.value, 37);
  assert.equal(air.scale, 'eu');
  assert.deepEqual(air.details.map(item => [item.label, item.value]), [['PM2.5', 13.5], ['PM10', 14.9], ['O₃', 60]]);
});

test('option sensors override attributes, missing values stay undefined, pollen is listed', () => {
  const states = {
    'sensor.aqi': { state: '55', attributes: {} },
    'sensor.pm25': { state: 'unavailable', attributes: {} },
    'sensor.birch': { state: '12', attributes: { friendly_name: 'Birch', unit_of_measurement: 'grains/m³' } },
  };
  const air = readAir(states, { air_quality: 'sensor.aqi', pm25: 'sensor.pm25', pollen: ['sensor.birch', 'sensor.gone'], aqi_scale: 'us' });
  assert.equal(air.value, 55);
  assert.equal(air.scale, 'us');
  assert.equal(air.details[0].value, undefined);
  assert.deepEqual(air.pollen.map(item => [item.label, item.value, item.unit]), [['Birch', 12, 'grains/m³'], ['sensor.gone', undefined, '']]);
});

test('unavailable main entity gives no value', () => {
  assert.equal(readAir({ 'sensor.aqi': { state: 'unavailable', attributes: {} } }, { air_quality: 'sensor.aqi' }).value, undefined);
});
