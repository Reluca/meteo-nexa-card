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
const update = (page, script) => page.evaluate(script);

const PHASES = /New moon|Waxing crescent|First quarter|Waxing gibbous|Full moon|Waning gibbous|Last quarter|Waning crescent/;

test('moon phase is off by default, shows name and illumination when enabled', async ({ page }) => {
  await mount(page);
  await expect(page.locator('meteo-nexa-card .moon')).toHaveCount(0);
  await mount(page, { show_moon: true });
  await expect(page.locator('meteo-nexa-card .moon')).toContainText(PHASES);
  await expect(page.locator('meteo-nexa-card .moon')).toContainText(/\d+ %/);
  await expect(page.locator('meteo-nexa-card .moon-event')).toHaveCount(0);
});

test('moon events show the next full and new moon; the sensor overrides the phase', async ({ page }) => {
  await mount(page, { show_moon: true, show_moon_events: true, moon: 'sensor.moon' });
  await expect(page.locator('meteo-nexa-card .moon-event')).toHaveCount(2);
  await expect(page.locator('meteo-nexa-card .moon')).toContainText('Full moon');
  await expect(page.locator('meteo-nexa-card .moon')).not.toContainText('%');
  await update(page, () => { hass.states['sensor.moon'].state = 'waning_crescent'; card.hass = hass; });
  await expect(page.locator('meteo-nexa-card .moon')).toContainText('Waning crescent');
});

test('moon phase is hidden in compact mode', async ({ page }) => {
  await mount(page, { show_moon: true, mode: 'compact' });
  await expect(page.locator('meteo-nexa-card .moon')).toHaveCount(0);
});

test('air quality chip shows value and European level, US scale changes the level', async ({ page }) => {
  await mount(page, { air_quality: 'air_quality.home' });
  const chip = page.locator('meteo-nexa-card .air-chip');
  await expect(chip).toContainText('37');
  await expect(chip).toContainText('Fair');
  await expect(page.locator('meteo-nexa-card .air-item')).toHaveCount(0);
  await mount(page, { air_quality: 'air_quality.home', aqi_scale: 'us' });
  await expect(page.locator('meteo-nexa-card .air-chip')).toContainText('Good');
});

test('air quality details list fine dust, gases and pollen; sensors override attributes', async ({ page }) => {
  await mount(page, { air_quality: 'air_quality.home', show_air_quality_details: true, pollen: ['sensor.pollen_birch'], pm10: 'sensor.temperature' });
  const items = page.locator('meteo-nexa-card .air-item');
  await expect(items.filter({ hasText: 'PM2.5' })).toContainText('13.5');
  await expect(items.filter({ hasText: 'PM10' })).toContainText('19.7');
  await expect(items.filter({ hasText: 'Birch' })).toContainText('12');
  await expect(items.filter({ hasText: 'Birch' })).toContainText('grains/m³');
});

test('air quality: tap opens more info, unavailable entity shows a dash', async ({ page }) => {
  await mount(page, { air_quality: 'air_quality.home' });
  await update(page, () => { window.moreInfo = []; card.addEventListener('hass-more-info', event => window.moreInfo.push(event.detail)); });
  await page.locator('meteo-nexa-card .air-chip').click();
  expect(await page.evaluate(() => window.moreInfo)).toEqual([{ entityId: 'air_quality.home' }]);
  await update(page, () => { hass.states['air_quality.home'].state = 'unavailable'; card.hass = hass; });
  await expect(page.locator('meteo-nexa-card .air-chip b')).toHaveText('—');
});

test('without air quality options nothing is rendered; invalid scale is rejected', async ({ page }) => {
  await mount(page);
  await expect(page.locator('meteo-nexa-card .air')).toHaveCount(0);
  const message = await page.evaluate(() => { try { card.setConfig({ entity: 'weather.home', aqi_scale: 'xx' }); return 'ok'; } catch (error) { return error.message; } });
  expect(message).toMatch(/aqi_scale/);
});

test('comparison source adds dashed lines, legend and a difference line in the tooltip', async ({ page }) => {
  await mount(page, { forecast: { type: 'hourly', compare_entity: 'weather.other' } });
  await page.waitForFunction(() => card.forecastChart.data.datasets.some(dataset => dataset.mnKind === 'compare'));
  const info = await page.evaluate(() => ({
    kinds: card.forecastChart.data.datasets.filter(dataset => dataset.mnKind === 'compare').map(dataset => [dataset.label, dataset.borderDash]),
    first: card.forecastChart.data.datasets.find(dataset => dataset.mnKind === 'compare').data[0],
    tooltip: card.forecastChart.options.plugins.tooltip.callbacks.afterBody([{ dataIndex: 0 }]),
    requests: harness.subscriptions.map(item => item.message.entity_id),
  }));
  expect(info.kinds[0][0]).toContain('Other');
  expect(info.kinds[0][1]).toEqual([5, 4]);
  expect(info.first).toBe(20);
  expect(info.tooltip.some(line => line.includes('Difference') && line.includes('-2'))).toBe(true);
  expect(info.requests).toContain('weather.other');
  await expect(page.locator('meteo-nexa-card .compare-legend')).toContainText('Other');
});

test('comparison source that is unavailable or does not support the type shows a notice; same entity is ignored', async ({ page }) => {
  await mount(page, { forecast: { type: 'hourly', compare_entity: 'weather.other' } });
  await update(page, () => { hass.states['weather.other'].attributes.supported_features = 0; card.hass = hass; });
  await expect(page.locator('meteo-nexa-card .forecast-status')).toContainText('Comparison source unavailable');
  await page.waitForFunction(() => !card.forecastChart.data.datasets.some(dataset => dataset.mnKind === 'compare'));
  await mount(page, { forecast: { compare_entity: 'weather.home' } });
  await expect(page.locator('meteo-nexa-card .compare-legend')).toHaveCount(0);
  expect(await page.evaluate(() => harness.subscriptions.length)).toBeLessThanOrEqual(2);
  const message = await page.evaluate(() => { try { card.setConfig({ entity: 'weather.home', forecast: { compare_entity: 'sensor.x' } }); return 'ok'; } catch (error) { return error.message; } });
  expect(message).toMatch(/compare_entity/);
});

test('switching daily and hourly moves the comparison subscription', async ({ page }) => {
  await mount(page, { forecast: { type: 'daily', compare_entity: 'weather.other', show_toggle: true } });
  await update(page, () => card.selectType('hourly', true));
  await page.waitForFunction(() => card.compareForecasts.length > 0);
  expect(await page.evaluate(() => [...card._requests.keys()].sort())).toEqual(['cmp:hourly', 'hourly']);
});

test('editor: moon, air quality and comparison options', async ({ page }) => {
  await page.evaluate(() => { window.mount(); window.mountEditor(); });
  await page.getByLabel('Show moon phase').check();
  await page.getByLabel('Show next full and new moon').check();
  await page.getByLabel('Moon phase sensor (optional, Moon integration)').fill('sensor.moon');
  await page.getByLabel('Moon phase sensor (optional, Moon integration)').press('Tab');
  await page.getByRole('button', { name: 'Air quality', exact: true }).click();
  await page.getByLabel('Air quality entity or AQI sensor').fill('air_quality.home');
  await page.getByLabel('Air quality entity or AQI sensor').press('Tab');
  await page.getByLabel('AQI scale').selectOption('us');
  await page.getByLabel('Pollen sensors (separated by commas)').fill('sensor.pollen_birch, sensor.pollen_grass');
  await page.getByLabel('Pollen sensors (separated by commas)').press('Tab');
  await page.getByLabel('Show air quality details').check();
  await page.getByRole('button', { name: 'Forecast', exact: true }).click();
  await page.getByLabel('Comparison weather entity (second source)').selectOption('weather.other');
  expect(await page.evaluate(() => edits.at(-1))).toMatchObject({
    show_moon: true, show_moon_events: true, moon: 'sensor.moon', air_quality: 'air_quality.home', aqi_scale: 'us',
    pollen: ['sensor.pollen_birch', 'sensor.pollen_grass'], show_air_quality_details: true,
    forecast: { compare_entity: 'weather.other' },
  });
});

test('editor: large view shows moon events and air details as on by default', async ({ page }) => {
  await page.evaluate(() => { window.mount(); window.mountEditor({ show_moon: true }); });
  await page.getByRole('button', { name: 'Large view', exact: true }).click();
  await expect(page.getByLabel('Show next full and new moon')).toBeChecked();
  await page.getByRole('button', { name: 'Air quality', exact: true }).click();
  await expect(page.getByLabel('Show air quality details')).toBeChecked();
});
