import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', error => page.errors.push(error.message));
  await page.goto('/');
  await page.waitForFunction(() => window.ready);
});

test.afterEach(async ({ page }) => { expect(page.errors).toEqual([]); });

async function mount(page, config = {}) {
  await page.evaluate(config => window.mount(config), config);
  await page.waitForFunction(() => window.card.forecastChart);
}

const DAILY = days => `Array.from({ length: ${days} }, (_, index) => ({
  datetime: new Date(new Date().setHours(0, 0, 0, 0) + index * 86400000).toISOString(),
  temperature: 20 + index, templow: 10, condition: 'sunny', wind_speed: 10, wind_bearing: 90 }))`;

test('last_changed_source picks the timestamp of the last changed line', async ({ page }) => {
  await mount(page, { show_last_changed: true });
  await page.evaluate(() => {
    const state = hass.states['weather.home'];
    state.last_changed = new Date(Date.now() - 10 * 60000).toISOString();
    state.last_updated = new Date(Date.now() - 2 * 3600000).toISOString();
    card.hass = { ...hass };
  });
  await expect(page.locator('meteo-nexa-card .updated')).toContainText('10 minutes ago');
  await page.evaluate(() => { card.setConfig({ ...card._rawConfig, last_changed_source: 'updated' }); });
  await expect(page.locator('meteo-nexa-card .updated')).toContainText('2 hours ago');
  // "reported" falls back to the update time when Home Assistant does not deliver it.
  await page.evaluate(() => { card.setConfig({ ...card._rawConfig, last_changed_source: 'reported' }); });
  await expect(page.locator('meteo-nexa-card .updated')).toContainText('2 hours ago');
  await page.evaluate(() => {
    hass.states['weather.home'].last_reported = new Date(Date.now() - 5 * 60000).toISOString();
    card.hass = { ...hass };
  });
  await expect(page.locator('meteo-nexa-card .updated')).toContainText('5 minutes ago');
});

test('last_changed_source rejects unknown values', async ({ page }) => {
  await mount(page);
  expect(await page.evaluate(() => {
    try { card.setConfig({ entity: 'weather.home', last_changed_source: 'always' }); return 'ok'; } catch (error) { return error.message; }
  })).toContain('last_changed_source');
});

test('own position calculates sunrise and sunset, also without a sun entity', async ({ page }) => {
  await mount(page, { sun_latitude: 52.52, sun_longitude: 13.405, sun_timezone: 'UTC' });
  const text = await page.locator('meteo-nexa-card .attributes').innerText();
  expect(text).toMatch(/\d{1,2}:\d{2}/);
  expect(await page.evaluate(() => card.sun.attributes.calculated)).toBe(true);
  // the fixture sun entity says 06:00 and 18:00 local time; the calculation does not
  expect(await page.evaluate(() => Date.parse(card.sun.attributes.next_rising) !== Date.parse(hass.states['sun.sun'].attributes.next_rising))).toBe(true);
  await page.evaluate(() => { card.setConfig({ entity: 'weather.home', forecast: { disable_animation: true } }); });
  expect(await page.evaluate(() => card.sun.attributes.calculated)).toBeUndefined();
  await page.evaluate(() => {
    delete hass.states['sun.sun'];
    hass.config = { ...hass.config, latitude: 48.1, longitude: 11.6 };
    card.hass = { ...hass };
  });
  expect(await page.evaluate(() => card.sun.attributes.calculated)).toBe(true);
  await expect(page.locator('meteo-nexa-card .attributes')).toContainText(/\d{1,2}:\d{2}/);
});

test('sun position needs both coordinates in range', async ({ page }) => {
  const check = config => page.evaluate(config => {
    try { card.setConfig({ entity: 'weather.home', ...config }); return 'ok'; } catch (error) { return error.message; }
  }, config);
  await mount(page);
  expect(await check({ sun_latitude: 50 })).toContain('together');
  expect(await check({ sun_latitude: 95, sun_longitude: 10 })).toContain('between');
  expect(await check({ sun_latitude: '50.5', sun_longitude: '10.2' })).toBe('ok');
});

test('sun position stays the same object between updates (no needless chart redraw)', async ({ page }) => {
  await mount(page, { sun_latitude: 52.52, sun_longitude: 13.405 });
  expect(await page.evaluate(() => { const first = card.sun; card.hass = { ...hass }; return first === card.sun; })).toBe(true);
});

test('extra rows show per-day values under the daily forecast and stay out of the hourly view', async ({ page }) => {
  const today = await page.evaluate(() => new Date().toLocaleDateString('en-CA'));
  await mount(page, { forecast: { type: 'daily', extra_rows: [
    { entity: 'sensor.sunshine', attribute: 'days', value_key: 'hours', unit: 'h', icon: 'mdi:weather-sunny', decimals: 0 },
  ] } });
  await page.evaluate(`hass.states['sensor.sunshine'] = { state: 'ok', attributes: { days: [
    { date: '${today}', hours: 6.4 }, { date: '2999-01-01', hours: 9 } ] } }; card.hass = { ...hass };`);
  await page.evaluate(`harness.subscriptions[0].callback({ forecast: ${DAILY(5)} })`);
  const cells = page.locator('meteo-nexa-card .extra-row .extra-cell');
  await expect(cells).toHaveCount(5);
  await expect(cells.first()).toContainText('6 h');
  await expect(cells.nth(1).locator('span span')).toHaveCount(0);
  await page.evaluate(() => { card.selectType('hourly'); });
  await expect(page.locator('meteo-nexa-card .extra-row')).toHaveCount(0);
});

test('extra rows need an entity in each entry', async ({ page }) => {
  await mount(page);
  expect(await page.evaluate(() => {
    try { card.setConfig({ entity: 'weather.home', forecast: { extra_rows: [{ attribute: 'x' }] } }); return 'ok'; } catch (error) { return error.message; }
  })).toContain('extra_rows');
});

test('highlight_today marks today in the daily chart only', async ({ page }) => {
  await mount(page, { forecast: { type: 'daily', highlight_today: true } });
  await page.evaluate(`harness.subscriptions[0].callback({ forecast: ${DAILY(5)} })`);
  await page.waitForFunction(() => card.forecastChart.options.plugins.mnToday.enabled);
  expect(await page.evaluate(() => card.forecastChart.options.plugins.mnToday.index)).toBe(0);
  await mount(page, { forecast: { type: 'daily' } });
  expect(await page.evaluate(() => card.forecastChart.options.plugins.mnToday.enabled)).toBe(false);
  await mount(page, { forecast: { type: 'hourly', highlight_today: true } });
  expect(await page.evaluate(() => card.forecastChart.options.plugins.mnToday.enabled)).toBe(false);
});

test('description_attribute reads a text attribute of the weather or the description entity', async ({ page }) => {
  await mount(page, { show_description: true, description_attribute: 'summary' });
  await page.evaluate(() => { hass.states['weather.home'].attributes.summary = 'Light rain tonight'; card.hass = { ...hass }; });
  await expect(page.locator('meteo-nexa-card .description')).toContainText('Light rain tonight');
  await page.evaluate(() => {
    hass.states['sensor.text'] = { state: 'x', attributes: { summary: 'From the sensor' } };
    card.setConfig({ ...card._rawConfig, description: 'sensor.text' });
  });
  await expect(page.locator('meteo-nexa-card .description')).toContainText('From the sensor');
  await page.evaluate(() => { delete hass.states['sensor.text'].attributes.summary; card.hass = { ...hass }; });
  await expect(page.locator('meteo-nexa-card .description')).toContainText('—');
});

test('show_hour_leading_zero controls the zero in the hours', async ({ page }) => {
  await mount(page);
  const at = (setting) => page.evaluate(setting => {
    card.setConfig({ entity: 'weather.home', use_12hour_format: false, ...(setting === 'unset' ? {} : { show_hour_leading_zero: setting }) });
    return card.formatTime(new Date(2026, 0, 1, 9, 5));
  }, setting);
  expect(await at(true)).toBe('09:05');
  expect(await at(false)).toBe('9:05');
  expect(await at('unset')).toMatch(/9:05/);
});

test('extra values in the header show entities and attributes', async ({ page }) => {
  await mount(page, { extra_values: ['sensor.temperature', { entity: 'sensor.pv', attribute: 'power', name: 'PV', icon: 'mdi:solar-power', unit: 'W' }] });
  await page.evaluate(() => { hass.states['sensor.pv'] = { state: 'on', attributes: { power: 1250 } }; card.hass = { ...hass }; });
  const items = page.locator('meteo-nexa-card .extra-value');
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText('19.7 °C');
  await expect(items.nth(1)).toContainText('1,250 W');
  await page.evaluate(() => { delete hass.states['sensor.pv']; card.hass = { ...hass }; });
  await expect(items.nth(1)).toContainText('—');
});

test('classic header layout puts the clock in the same line as the temperature', async ({ page }) => {
  await mount(page, { show_time: true, show_day: true, show_date: true, header_layout: 'classic' });
  await expect(page.locator('meteo-nexa-card ha-card.classic')).toHaveCount(1);
  const [temperature, clock] = await page.evaluate(() => {
    const root = card.shadowRoot;
    return [root.querySelector('.main > div > div').getBoundingClientRect(), root.querySelector('.current-time').getBoundingClientRect()];
  });
  expect(Math.abs((temperature.top + temperature.bottom) / 2 - (clock.top + clock.bottom) / 2)).toBeLessThan(temperature.height);
  expect(clock.left).toBeGreaterThan(temperature.right);
  expect(await page.evaluate(() => getComputedStyle(card.shadowRoot.querySelector('.current-time')).position)).toBe('static');
});

test('header_layout rejects unknown values', async ({ page }) => {
  await mount(page);
  expect(await page.evaluate(() => {
    try { card.setConfig({ entity: 'weather.home', header_layout: 'wide' }); return 'ok'; } catch (error) { return error.message; }
  })).toContain('header_layout');
});

test('a forecast without wind values shows no row of dashes', async ({ page }) => {
  await mount(page, { forecast: { type: 'daily' } });
  await page.evaluate(() => harness.subscriptions[0].callback({ forecast: makeForecasts('daily').map(({ wind_speed, wind_bearing, ...rest }) => rest) }));
  await expect(page.locator('meteo-nexa-card .wind-details')).toHaveCount(0);
  await page.evaluate(() => harness.subscriptions[0].callback({ forecast: makeForecasts('daily') }));
  await expect(page.locator('meteo-nexa-card .wind-details')).toHaveCount(1);
});

test('the temperature axis follows a new forecast', async ({ page }) => {
  await mount(page, { forecast: { type: 'daily' } });
  const max = () => page.evaluate(() => card.forecastChart.scales.TempAxis.max);
  const before = await max();
  await page.evaluate(() => harness.subscriptions[0].callback({ forecast: makeForecasts('daily').map(item => ({ ...item, temperature: item.temperature + 15 })) }));
  await page.waitForFunction(before => card.forecastChart.scales.TempAxis.max > before + 10, before);
  const after = await max();
  const top = await page.evaluate(() => Math.max(...card.forecastChart.data.datasets[0].data));
  expect(after).toBeGreaterThanOrEqual(top + 3);
});

test('the default temperature colours are dark enough for a light theme', async ({ page }) => {
  const luminance = hex => {
    const value = parseInt(hex.slice(1), 16);
    const channel = shift => { const c = ((value >> shift) & 255) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0);
  };
  const colours = await page.evaluate(async () => {
    const units = await import('/src/units.js').catch(() => null);
    return units ? [units.comfortColor(25), units.beaufortColor(35), units.beaufortColor(45)] : null;
  });
  test.skip(!colours, 'source module not served');
  for (const colour of colours) expect(1.05 / (luminance(colour) + 0.05)).toBeGreaterThan(2);
});

test('the editor offers the new options and writes decimal coordinates', async ({ page }) => {
  await page.evaluate(() => { window.mount(); window.mountEditor({ show_last_changed: true }); });
  await page.getByLabel('Sun latitude (empty = Home Assistant)').fill('52.52');
  await page.getByLabel('Sun latitude (empty = Home Assistant)').dispatchEvent('change');
  expect(await page.evaluate(() => window.edits.at(-1).sun_latitude)).toBe(52.52);
  await page.getByLabel('Last changed source').selectOption('updated');
  expect(await page.evaluate(() => window.edits.at(-1).last_changed_source)).toBe('updated');
  await page.getByLabel('Header layout').selectOption('classic');
  expect(await page.evaluate(() => window.edits.at(-1).header_layout)).toBe('classic');
  await page.getByLabel('Show leading zero in hours').uncheck();
  expect(await page.evaluate(() => window.edits.at(-1).show_hour_leading_zero)).toBe(false);
  await page.getByRole('button', { name: 'Forecast', exact: true }).click();
  await page.getByLabel('Highlight today (daily forecast)').check();
  expect(await page.evaluate(() => window.edits.at(-1).forecast.highlight_today)).toBe(true);
  await page.getByRole('button', { name: 'Alternate entities' }).click();
  await page.getByLabel('Description attribute (for example content)').fill('content');
  await page.getByLabel('Description attribute (for example content)').dispatchEvent('change');
  expect(await page.evaluate(() => window.edits.at(-1).description_attribute)).toBe('content');
});
