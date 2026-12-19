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

test('notice when the source delivers fewer days or hours than asked for', async ({ page }) => {
  await mount(page, { forecast: { type: 'daily', days: 14 } });
  await expect(page.locator('meteo-nexa-card .forecast-note')).toHaveText('The source delivers only 12 days');
  await mount(page, { forecast: { type: 'daily', days: 5 } });
  await expect(page.locator('meteo-nexa-card .forecast-note')).toHaveCount(0);
  await mount(page, { forecast: { type: 'hourly', hours: 72 } });
  await expect(page.locator('meteo-nexa-card .forecast-note')).toHaveText('The source delivers only 12 hours');
  await mount(page, { forecast: { type: 'daily', number_of_forecasts: 20 } });
  await expect(page.locator('meteo-nexa-card .forecast-note')).toContainText('only 12 days');
  await mount(page);
  await expect(page.locator('meteo-nexa-card .forecast-note')).toHaveCount(0);
});

test('measured temperature is compared with the hourly forecast of now', async ({ page }) => {
  await mount(page, { measured_temperature: 'sensor.temperature' });
  const chip = page.locator('meteo-nexa-card .measured-chip');
  await expect(chip).toContainText('19.7°');
  await expect(chip).toContainText('18°');
  await expect(chip).toContainText('+1.7°');
  expect(await page.evaluate(() => harness.subscriptions.map(item => item.message.forecast_type).sort())).toEqual(['daily', 'hourly']);
  await page.evaluate(() => { window.moreInfo = []; card.addEventListener('hass-more-info', event => window.moreInfo.push(event.detail)); });
  await chip.click();
  expect(await page.evaluate(() => window.moreInfo)).toEqual([{ entityId: 'sensor.temperature' }]);
  await page.evaluate(() => { hass.states['sensor.temperature'].state = 'unavailable'; card.hass = { ...hass }; });
  await expect(page.locator('meteo-nexa-card .measured-chip')).toHaveCount(0);
});

test('without the option there is no measured chip and no extra hourly request', async ({ page }) => {
  await mount(page);
  await expect(page.locator('meteo-nexa-card .measured-chip')).toHaveCount(0);
  expect(await page.evaluate(() => harness.subscriptions.map(item => item.message.forecast_type))).toEqual(['daily']);
});

test('table and zoom are off by default', async ({ page }) => {
  await mount(page);
  await expect(page.locator('meteo-nexa-card .forecast-table')).toHaveCount(0);
  await expect(page.locator('meteo-nexa-card .zoom-bar')).toHaveCount(0);
});

test('forecast table shows the visible entries with units', async ({ page }) => {
  await mount(page, { forecast: { type: 'hourly', show_table: true, number_of_forecasts: 12 } });
  const rows = page.locator('meteo-nexa-card .forecast-table tbody tr');
  await expect(rows).toHaveCount(12);
  const head = page.locator('meteo-nexa-card .forecast-table thead');
  await expect(head).toContainText('Wind');
  await expect(head).toContainText('km/h');
  await expect(head).toContainText('Precipitations');
  await expect(rows.first()).toContainText('18°');
  await expect(rows.first()).toContainText('SW');
});

test('zoom narrows chart, rows and table together and stays within limits', async ({ page }) => {
  await mount(page, { forecast: { type: 'hourly', show_table: true, zoom: true, number_of_forecasts: 12 } });
  const labels = () => page.evaluate(() => card.forecastChart.data.labels.length);
  const rows = page.locator('meteo-nexa-card .forecast-table tbody tr');
  const button = name => page.locator(`meteo-nexa-card .zoom-button[aria-label="${name}"]`);
  await expect(button('Zoom out')).toBeDisabled();
  await expect(button('Show all')).toBeDisabled();
  await button('Zoom in').click();
  await expect.poll(labels).toBe(6);
  await expect(rows).toHaveCount(6);
  await expect(page.locator('meteo-nexa-card .forecast-item')).toHaveCount(6);
  await button('Zoom in').click();
  await expect.poll(labels).toBe(3);
  await expect(button('Zoom in')).toBeDisabled();
  const first = await rows.first().innerText();
  await button('Later').click();
  await expect(rows.first()).not.toHaveText(first);
  for (let step = 0; step < 6; step += 1) { if (await button('Later').isDisabled()) break; await button('Later').click(); }
  await expect(button('Later')).toBeDisabled();
  expect(await labels()).toBe(3);
  await button('Earlier').click();
  await button('Zoom out').click();
  await expect.poll(labels).toBe(6);
  await button('Show all').click();
  await expect.poll(labels).toBe(12);
  await expect(button('Show all')).toBeDisabled();
});

test('zoom resets when switching between daily and hourly', async ({ page }) => {
  await mount(page, { forecast: { type: 'daily', zoom: true, show_toggle: true } });
  await page.locator('meteo-nexa-card .zoom-button[aria-label="Zoom in"]').click();
  expect(await page.evaluate(() => card._zoom.count)).toBeGreaterThan(0);
  await page.evaluate(() => card.selectType('hourly', true));
  expect(await page.evaluate(() => card._zoom)).toEqual({ start: 0, count: 0 });
});

test('large view shows table and zoom by default', async ({ page }) => {
  await mount(page, { expanded: true });
  await page.evaluate(() => card.openExpanded());
  await page.waitForFunction(() => document.querySelector('[data-meteo-nexa-expanded]')?.shadowRoot.querySelector('meteo-nexa-card')?.shadowRoot.querySelector('.forecast-table'));
  expect(await page.evaluate(() => {
    const inner = document.querySelector('[data-meteo-nexa-expanded]').shadowRoot.querySelector('meteo-nexa-card');
    return [inner.config.forecast.show_table, inner.config.forecast.zoom, !!inner.shadowRoot.querySelector('.zoom-bar')];
  })).toEqual([true, true, true]);
  expect(await page.evaluate(() => !!card.shadowRoot.querySelector('.forecast-table'))).toBe(false);
});

test('editor: table, zoom and measured temperature', async ({ page }) => {
  await page.evaluate(() => { window.mount(); window.mountEditor(); });
  await page.getByRole('button', { name: 'Forecast', exact: true }).click();
  await page.getByLabel('Show forecast table').check();
  await page.getByLabel('Show zoom buttons').check();
  await page.getByLabel('Measured temperature sensor (compared with the forecast)').fill('sensor.temperature');
  await page.getByLabel('Measured temperature sensor (compared with the forecast)').press('Tab');
  expect(await page.evaluate(() => edits.at(-1))).toMatchObject({
    measured_temperature: 'sensor.temperature', forecast: { show_table: true, zoom: true },
  });
  await page.getByRole('button', { name: 'Large view', exact: true }).click();
  await expect(page.getByLabel('Show forecast table')).toBeChecked();
  await expect(page.getByLabel('Show zoom buttons')).toBeChecked();
});
