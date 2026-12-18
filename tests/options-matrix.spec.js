import { test, expect } from '@playwright/test';

// One row per setting: the configuration, the weather entity attributes it needs and the visible
// result. The same table is documented in docs/test-checklist.md.
const ATTRS = {
  apparent_temperature: 14.2, dew_point: 7.3, visibility: 24, visibility_unit: 'km',
  uv_index: 5, wind_gust_speed: 33, description: 'Light drizzle', wind_speed: 12, wind_bearing: 220,
};

// Each case: [name, config, expectations]; expectations: text, noText, has, hasNot (selectors), js (page expression that must be true)
const CASES = [
  ['show_main false hides the main block', { show_main: false }, { hasNot: ['.main'] }],
  ['show_temperature false hides the temperature', { show_temperature: false }, { noText: ['18.5'] }],
  ['show_current_condition false hides the condition text', { show_current_condition: false }, { hasNot: ['.current-condition'] }],
  ['show_attributes false hides humidity, pressure, wind', { show_attributes: false }, { hasNot: ['.attributes'] }],
  ['show_humidity false', { show_humidity: false }, { noText: ['65 %'] }],
  ['show_pressure false', { show_pressure: false }, { noText: ['hPa'] }],
  ['show_sun false', { show_sun: false }, { hasNot: ['ha-icon[icon="mdi:weather-sunset-up"]'] }],
  ['show_wind_direction false', { show_wind_direction: false }, { hasNot: ['.attributes ha-icon[icon^="hass:arrow"]'] }],
  ['show_wind_speed false', { show_wind_speed: false }, { hasNot: ['.attributes ha-icon[icon="hass:weather-windy"]'] }],
  ['show_feels_like true shows the value of the entity', { show_feels_like: true }, { text: ['14.2'], has: ['.feels-like'] }],
  ['show_feels_like true without data shows a dash', { show_feels_like: true }, { attrs: { apparent_temperature: undefined }, has: ['.feels-like'], text: ['—'] }],
  ['feels_like sensor wins over the entity', { show_feels_like: true, feels_like: 'sensor.temperature' }, { text: ['19.7'] }],
  ['show_description true', { show_description: true }, { has: ['.description'], text: ['Light drizzle'] }],
  ['show_dew_point true', { show_dew_point: true }, { text: ['7.3'] }],
  ['show_dew_point true without data shows a dash', { show_dew_point: true }, { attrs: { dew_point: undefined }, text: ['—'] }],
  ['show_visibility true', { show_visibility: true }, { text: ['24 km'] }],
  ['show_wind_gust_speed true', { show_wind_gust_speed: true }, { text: ['33'] }],
  ['show_wind_gust_speed true without data shows a dash', { show_wind_gust_speed: true }, { attrs: { wind_gust_speed: undefined }, text: ['—'] }],
  ['UV index is shown when the entity provides it', {}, { text: ['UV: 5'] }],
  ['show_uv false hides the UV index', { show_uv: false }, { noText: ['UV: 5'] }],
  ['show_last_changed true', { show_last_changed: true }, { has: ['.updated'] }],
  ['show_time true shows the clock', { show_time: true }, { has: ['.current-time #digital-clock'] }],
  ['show_time with show_day and show_date', { show_time: true, show_day: true, show_date: true }, { has: ['.date-text.day', '.date-text.date'] }],
  ['show_date shows DD.MM.YYYY centred under the clock', { show_time: true, show_date: true }, { text: ['\\d{2}\\.\\d{2}\\.\\d{4}'], js: "getComputedStyle(card.shadowRoot.querySelector('.current-time')).textAlign === 'center'" }],
  ['show_time false hides the clock', { show_time: false }, { hasNot: ['.current-time'] }],
  ['use_12hour_format true uses AM/PM', { show_time: true, use_12hour_format: true }, { text: ['AM|PM'] }],
  ['show_sun_elevation true', { show_sun_elevation: true }, { attrs: {}, sun: { elevation: 31.4 }, has: ['ha-icon[icon="mdi:angle-acute"]'], text: ['31°'] }],
  ['animated_icons true uses images', { animated_icons: true }, { has: ['.main img'], hasNot: ['.main ha-icon'] }],
  ['animated_icons false uses ha-icon', { animated_icons: false }, { has: ['.main ha-icon'], hasNot: ['.main img'] }],
  ['icon_style style2 uses another icon set', { animated_icons: true, icon_style: 'style2' }, { js: "card.shadowRoot.querySelector('.main img').src !== ''" }],
  ['icons_size changes icon size', { animated_icons: true, icons_size: 40 }, { js: "card.shadowRoot.querySelector('.main img').offsetWidth === 80" }],
  ['current_temp_size changes the font size', { current_temp_size: 40 }, { js: "parseFloat(getComputedStyle(card.shadowRoot.querySelector('.main')).fontSize) === 40" }],
  ['title shows a card header', { title: 'My weather' }, { js: "card.shadowRoot.querySelector('ha-card').getAttribute('header') === 'My weather'" }],
  ['locale de translates condition and labels', { locale: 'de', show_feels_like: true }, { text: ['Sonne', 'Gefühlt'] }],
  ['units.pressure mmHg converts', { units: { pressure: 'mmHg' } }, { text: ['761'] }],
  ['units.speed m/s converts', { units: { speed: 'm/s' } }, { text: ['3 m/s'] }],
  ['units.speed Bft converts', { units: { speed: 'Bft' } }, { text: ['Bft'] }],
  ['mode compact', { mode: 'compact' }, { has: ['ha-card.compact'] }],
  ['mode detailed', { mode: 'detailed' }, { hasNot: ['ha-card.compact'] }],
  ['accent_color sets the accent', { accent_color: '#ff0000', forecast: { show_toggle: true, type: 'hourly' } }, { js: "getComputedStyle(card.shadowRoot.querySelector('.card')).getPropertyValue('--mn-accent').trim() === '#ff0000'" }],
  ['show_hints true shows hints for rain in the hourly forecast', { show_hints: true }, { hourly: 'rain', has: ['.hints'] }],
  ['show_hints false shows none', { show_hints: false }, { hourly: 'rain', hasNot: ['.hints'] }],
  ['forecast.show_toggle shows the chips', { forecast: { show_toggle: true } }, { has: ['.toolbar .chip'] }],
  ['forecast.condition_icons false', { forecast: { condition_icons: false } }, { hasNot: ['.conditions'] }],
  ['forecast.show_wind_forecast false', { forecast: { show_wind_forecast: false } }, { hasNot: ['.wind-details'] }],
  ['forecast.show_wind_forecast true', { forecast: { show_wind_forecast: true } }, { has: ['.wind-details'] }],
  ['forecast.show_wind_direction_label true', { forecast: { show_wind_direction_label: true } }, { text: ['SW'] }],
  ['forecast.show_wind_gust true', { forecast: { show_wind_gust: true } }, { has: ['.wind-details'] }],
  ['forecast.round_temp true', { forecast: { round_temp: true } }, { js: "card.forecastChart.data.datasets[0].data.every(v => Number.isInteger(v))" }],
  ['forecast.round_temp false keeps decimals', { forecast: { round_temp: false } }, { js: "card.forecastChart.data.datasets[0].data.some(v => !Number.isInteger(v))" }],
  ['forecast.precipitation_type probability', { forecast: { precipitation_type: 'probability' } }, { js: "card.forecastChart.data.datasets.some(d => d.mnKind === 'precip' && d.data.includes(7))" }],
  ['forecast.show_probability true', { forecast: { show_probability: true } }, { js: "!!card.forecastChart" }],
  ['forecast.chart_height', { forecast: { chart_height: 240 } }, { js: "card.shadowRoot.querySelector('.chart-container').offsetHeight === 240" }],
  ['forecast.style style2', { forecast: { style: 'style2' } }, { js: "!!card.forecastChart" }],
  ['forecast.number_of_forecasts limits columns', { forecast: { number_of_forecasts: 4 } }, { js: "card.forecastChart.data.labels.length === 4" }],
  ['forecast.temperature1_color', { forecast: { temperature1_color: 'rgb(1, 2, 3)' } }, { js: "card.forecastChart.data.datasets[0].borderColor === 'rgb(1, 2, 3)'" }],
  ['forecast.temperature2_color', { forecast: { temperature2_color: 'rgb(4, 5, 6)' } }, { js: "card.forecastChart.data.datasets.some(d => d.borderColor === 'rgb(4, 5, 6)')" }],
  ['forecast.precipitation_color', { forecast: { precipitation_color: 'rgb(7, 8, 9)' } }, { js: "card.forecastChart.data.datasets.some(d => d.backgroundColor === 'rgb(7, 8, 9)')" }],
  ['forecast.interactive false', { forecast: { interactive: false } }, { js: "card.forecastChart.options.interaction?.mode !== 'index'" }],
  ['forecast.temperature_colors comfort', { forecast: { temperature_colors: 'comfort' } }, { js: "!!card.forecastChart.data.datasets[0].segment" }],
  ['forecast.temperature_line dashed', { forecast: { temperature_line: 'dashed' } }, { js: "card.forecastChart.data.datasets[0].borderDash?.length > 0" }],
  ['forecast.fill_temperature_range', { forecast: { fill_temperature_range: true } }, { js: "card.forecastChart.data.datasets.some(d => d.fill)" }],
  ['forecast.show_probability_line', { forecast: { show_probability_line: true } }, { js: "card.forecastChart.data.datasets.some(d => d.mnKind === 'probability')" }],
  ['forecast.show_wind_in_chart', { forecast: { show_wind_in_chart: true } }, { js: "card.forecastChart.data.datasets.some(d => d.mnKind === 'wind')" }],
  ['forecast.hours limits hourly', { forecast: { type: 'hourly', hours: 6 } }, { js: "card.forecastChart.data.labels.length <= 7 && card.forecastChart.data.labels.length >= 5" }],
  ['forecast.days limits daily', { forecast: { type: 'daily', days: 3 } }, { js: "card.forecastChart.data.labels.length <= 3" }],
  ['forecast.type hourly', { forecast: { type: 'hourly' } }, { js: "card.forecastType === 'hourly'" }],
];

test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', error => page.errors.push(error.message));
  await page.goto('/');
  await page.waitForFunction(() => window.ready);
});
test.afterEach(async ({ page }) => { expect(page.errors).toEqual([]); });

for (const [name, config, expectations] of CASES) {
  test(name, async ({ page }) => {
    await page.evaluate(([config, expectations, attrs]) => {
      window.mount(config);
      const state = window.hass.states['weather.home'];
      const next = { ...state.attributes, ...attrs, ...(expectations.attrs || {}) };
      for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
      window.hass.states['weather.home'] = { ...state, attributes: next };
      if (expectations.sun) window.hass.states['sun.sun'].attributes = { ...window.hass.states['sun.sun'].attributes, ...expectations.sun };
      window.card.hass = { ...window.hass };
    }, [config, expectations, ATTRS]);
    await expect(page.locator('meteo-nexa-card')).toBeVisible();
    await page.waitForFunction(() => window.card.forecastChart || window.card.shadowRoot.querySelector('.main, .attributes'));
    await page.evaluate(() => window.card.updateComplete);
    const read = () => page.evaluate(() => window.card.shadowRoot.querySelector('ha-card')?.innerText || '');
    const text = await read();
    for (const wanted of expectations.text || []) expect(text).toMatch(new RegExp(wanted));
    for (const unwanted of expectations.noText || []) expect(text).not.toContain(unwanted);
    for (const selector of expectations.has || []) {
      expect(await page.evaluate(selector => window.card.shadowRoot.querySelectorAll(selector).length, selector), selector).toBeGreaterThan(0);
    }
    for (const selector of expectations.hasNot || []) {
      expect(await page.evaluate(selector => window.card.shadowRoot.querySelectorAll(selector).length, selector), selector).toBe(0);
    }
    if (expectations.js) expect(await page.evaluate(code => eval(code), expectations.js), expectations.js).toBe(true);
  });
}
