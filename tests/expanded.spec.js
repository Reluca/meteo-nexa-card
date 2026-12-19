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

const open = page => page.evaluate(() => card.openExpanded());
const inner = page => page.evaluate(() => {
  const view = document.querySelector('[data-meteo-nexa-expanded]');
  const card = view?.shadowRoot.querySelector('meteo-nexa-card');
  return card ? { config: card.config, forecastType: card.forecastType, items: card.forecastItems } : null;
});

test('no expand icon and no large view without the expanded option', async ({ page }) => {
  await mount(page);
  await expect(page.locator('meteo-nexa-card .expand-button')).toHaveCount(0);
  await page.evaluate(() => card.shadowRoot.querySelector('ha-card').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, composed: true })));
  expect(await inner(page)).toBeNull();
});

test('expand icon opens the large view and closing removes it again', async ({ page }) => {
  await mount(page, { expanded: { forecast: { type: 'hourly', hours: 48 } } });
  const button = page.locator('meteo-nexa-card .expand-button');
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute('aria-label', 'Open large view');
  await button.click();
  await expect(page.locator('[data-meteo-nexa-expanded] dialog')).toBeVisible();
  await page.waitForFunction(() => document.querySelector('[data-meteo-nexa-expanded]')
    .shadowRoot.querySelector('meteo-nexa-card').forecastChart);
  const state = await inner(page);
  expect(state.config.forecast).toMatchObject({ type: 'hourly', hours: 48, chart_height: 320 });
  expect(state.config.expanded).toBeUndefined();
  // the small card keeps its own settings
  expect(await page.evaluate(() => ({ type: card.config.forecast.type, height: card.config.forecast.chart_height })))
    .toEqual({ type: 'daily', height: 180 });
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-meteo-nexa-expanded]')).toHaveCount(0);
  await expect(button).toBeFocused();
});

test('close button and backdrop click close the large view', async ({ page }) => {
  await mount(page, { expanded: true });
  await open(page);
  await page.locator('[data-meteo-nexa-expanded] button.close').click();
  await expect(page.locator('[data-meteo-nexa-expanded]')).toHaveCount(0);
  await open(page);
  await page.mouse.click(2, 2);
  await expect(page.locator('[data-meteo-nexa-expanded]')).toHaveCount(0);
});

test('large view is configured independently and can start from defaults', async ({ page }) => {
  await mount(page, { show_hints: true, show_humidity: true, expanded: { inherit: false, show_humidity: false } });
  await open(page);
  const { config } = await inner(page);
  expect(config.show_humidity).toBe(false);
  expect(config.show_hints).toBe(false);
  expect(await page.evaluate(() => card.config.show_hints)).toBe(true);
});

test('double click opens only when the trigger is enabled and not on the main section', async ({ page }) => {
  await mount(page, { expanded: { trigger: ['double_tap'] } });
  await expect(page.locator('meteo-nexa-card .expand-button')).toHaveCount(0);
  await page.locator('meteo-nexa-card .chart-container').dblclick();
  await expect(page.locator('[data-meteo-nexa-expanded] dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-meteo-nexa-expanded]')).toHaveCount(0);
  await page.locator('meteo-nexa-card .main').dblclick();
  await expect(page.locator('[data-meteo-nexa-expanded]')).toHaveCount(0);
});

test('expand action opens the large view from a tap action', async ({ page }) => {
  await mount(page, { tap_action: { action: 'expand' } });
  await page.locator('meteo-nexa-card .main').click();
  await expect(page.locator('[data-meteo-nexa-expanded] dialog')).toBeVisible();
});

test('open large view follows configuration and hass updates and closes on removal', async ({ page }) => {
  await mount(page, { expanded: { forecast: { type: 'hourly' } } });
  await open(page);
  await page.evaluate(() => card.setConfig({ entity: 'weather.home', expanded: { forecast: { type: 'daily' } } }));
  expect((await inner(page)).config.forecast.type).toBe('daily');
  await page.evaluate(() => card.remove());
  await expect(page.locator('[data-meteo-nexa-expanded]')).toHaveCount(0);
});

test('invalid large view configuration is rejected', async ({ page }) => {
  await mount(page);
  const messages = await page.evaluate(() => ['x', { forecast: { type: 'weekly' } }, { mode: 'huge' }].map(expanded => {
    try { card.setConfig({ entity: 'weather.home', expanded }); return 'ok'; } catch (error) { return error.message; }
  }));
  expect(messages[0]).toMatch(/expanded must be/);
  expect(messages[1]).toMatch(/Forecast type/);
  expect(messages[2]).toMatch(/Mode/);
});

test('more info from the large view closes it and reaches the card', async ({ page }) => {
  await mount(page, { expanded: true });
  await page.evaluate(() => { window.moreInfo = []; card.addEventListener('hass-more-info', event => window.moreInfo.push(event.detail)); });
  await open(page);
  await page.waitForFunction(() => document.querySelector('[data-meteo-nexa-expanded]').shadowRoot.querySelector('meteo-nexa-card').shadowRoot.querySelector('.main'));
  await page.evaluate(() => document.querySelector('[data-meteo-nexa-expanded]').shadowRoot.querySelector('meteo-nexa-card').shadowRoot.querySelector('.main').click());
  await expect(page.locator('[data-meteo-nexa-expanded]')).toHaveCount(0);
  expect(await page.evaluate(() => window.moreInfo)).toEqual([{ entityId: 'weather.home' }]);
});

test('editor: large view has its own settings and does not touch the small card', async ({ page }) => {
  await page.evaluate(() => { window.mount({ forecast: { chart_height: 200 } }); window.mountEditor({ forecast: { chart_height: 200 } }); });
  await page.getByRole('button', { name: 'Large view', exact: true }).click();
  await page.getByLabel('Show expand icon').check();
  await page.getByRole('button', { name: 'Forecast', exact: true }).click();
  await expect(page.getByLabel('Chart height')).toHaveValue('320');
  await page.getByLabel('Chart height').fill('500');
  await page.getByLabel('Chart height').press('Tab');
  await page.getByLabel('Round temperatures').check();
  const edit = await page.evaluate(() => edits.at(-1));
  expect(edit.forecast).toEqual({ chart_height: 200 });
  expect(edit.expanded).toEqual({ trigger: ['icon'], forecast: { chart_height: 500, round_temp: true } });
  await page.getByLabel('Inherit unset options from the small card').uncheck();
  expect((await page.evaluate(() => edits.at(-1))).expanded.inherit).toBe(false);
  await page.getByRole('button', { name: 'Small card', exact: true }).click();
  await expect(page.getByLabel('Chart height')).toHaveValue('200');
});
