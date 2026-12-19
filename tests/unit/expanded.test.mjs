import test from 'node:test';
import assert from 'node:assert/strict';
import { buildExpandedConfig, expandedOptions, expandedTriggers, isViewOption, viewDefault } from '../../src/expanded.js';

const base = {
  type: 'custom:meteo-nexa-card', entity: 'weather.home', mode: 'compact', show_hints: true,
  forecast: { type: 'daily', hours: 12, chart_height: 100, number_of_forecasts: 5, round_temp: true, show_toggle: false },
  units: { speed: 'm/s' },
};

test('expanded is only active when configured', () => {
  assert.equal(expandedOptions(base), null);
  assert.deepEqual(expandedOptions({ expanded: true }), {});
  assert.deepEqual(expandedTriggers(base), []);
  assert.deepEqual(expandedTriggers({ expanded: true }), ['icon']);
  assert.deepEqual(expandedTriggers({ expanded: { trigger: ['icon', 'double_tap', 'x'] } }), ['icon', 'double_tap']);
  assert.deepEqual(expandedTriggers({ expanded: { trigger: 'double_tap' } }), ['double_tap']);
  assert.deepEqual(expandedTriggers({ expanded: { trigger: [] } }), []);
  assert.deepEqual(expandedTriggers({ expanded: { enabled: false } }), []);
});

test('large view inherits options but not size, period and layout', () => {
  const config = buildExpandedConfig({ ...base, expanded: { forecast: { type: 'hourly' } } });
  assert.equal(config.show_hints, true);
  assert.equal(config.mode, 'detailed');
  assert.equal(config.expanded, undefined);
  assert.deepEqual(config.forecast, {
    chart_height: 320, number_of_forecasts: 0, show_toggle: true, hours: 0, days: 0, show_table: true, zoom: true,
    round_temp: true, type: 'hourly',
  });
  assert.deepEqual(config.units, { speed: 'm/s' });
});

test('own options always win, including size and period', () => {
  const config = buildExpandedConfig({ ...base, expanded: {
    mode: 'auto', show_hints: false, forecast: { hours: 72, chart_height: 400, round_temp: false }, units: { pressure: 'mmHg' },
  } });
  assert.equal(config.mode, 'auto');
  assert.equal(config.show_hints, false);
  assert.equal(config.forecast.hours, 72);
  assert.equal(config.forecast.chart_height, 400);
  assert.equal(config.forecast.round_temp, false);
  assert.deepEqual(config.units, { speed: 'm/s', pressure: 'mmHg' });
});

test('inherit false starts from defaults and keeps only entity and type', () => {
  const config = buildExpandedConfig({ ...base, expanded: { inherit: false, show_main: false } });
  assert.equal(config.entity, 'weather.home');
  assert.equal(config.type, 'custom:meteo-nexa-card');
  assert.equal(config.show_hints, undefined);
  assert.equal(config.show_main, false);
  assert.equal(config.forecast.round_temp, undefined);
  assert.equal(config.units, undefined);
});

test('control keys never reach the inner card and the input stays untouched', () => {
  const input = Object.freeze({ ...base, expanded: Object.freeze({ enabled: true, trigger: ['icon'], inherit: true }) });
  const config = buildExpandedConfig(input);
  for (const key of ['enabled', 'trigger', 'inherit', 'expanded']) assert.equal(key in config, false, key);
  assert.equal(input.forecast.chart_height, 100);
});

test('view options are the ones that are not inherited', () => {
  assert.equal(isViewOption('mode'), true);
  assert.equal(isViewOption('forecast.chart_height'), true);
  assert.equal(isViewOption('forecast.round_temp'), false);
  assert.equal(viewDefault('forecast.chart_height'), 320);
  assert.equal(viewDefault('forecast.hours'), null);
});

test('large view shows moon events and air quality details by default', () => {
  const config = buildExpandedConfig({ ...base, show_moon_events: false, show_air_quality_details: false, expanded: {} });
  assert.equal(config.show_moon_events, true);
  assert.equal(config.show_air_quality_details, true);
  assert.equal(buildExpandedConfig({ ...base, expanded: { show_moon_events: false } }).show_moon_events, false);
});
