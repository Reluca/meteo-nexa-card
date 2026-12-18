import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', error => page.errors.push(error.message));
  await page.goto('/');
  await page.waitForFunction(() => window.ready);
});

test.afterEach(async ({ page }) => { expect(page.errors).toEqual([]); });

async function mount(page, config = {}, options = {}) {
  await page.evaluate(([config, options]) => window.mount(config, options), [config, options]);
  await expect(page.locator('meteo-nexa-card')).toBeVisible();
  await page.waitForFunction(() => window.card.forecastChart);
}

const hourlyItems = (count, extra = () => ({})) => `
  Array.from({ length: ${count} }, (_, index) => ({
    datetime: new Date(Date.now() + index * 3600000).toISOString(), temperature: 15, precipitation: 0,
    condition: 'cloudy', wind_speed: 10, wind_bearing: 220, ...(${extra.toString()})(index),
  }))`;

test.describe('layout modes', () => {
  test('compact mode: class, lower chart, no wind row unless requested', async ({ page }) => {
    await mount(page, { mode: 'compact' });
    await expect(page.locator('meteo-nexa-card ha-card.compact')).toHaveCount(1);
    await expect(page.locator('meteo-nexa-card .wind-detail')).toHaveCount(0);
    expect(await page.evaluate(() => card.shadowRoot.querySelector('.chart-container').offsetHeight)).toBeLessThanOrEqual(131);
    expect(await page.evaluate(() => card.forecastChart.config.options.plugins.datalabels !== undefined)).toBe(true);
    await page.evaluate(() => card.setConfig({ entity: 'weather.home', mode: 'compact', forecast: { show_wind_forecast: true, chart_height: 200 } }));
    await expect(page.locator('meteo-nexa-card .wind-detail')).not.toHaveCount(0);
    await expect.poll(() => page.evaluate(() => card.shadowRoot.querySelector('.chart-container').offsetHeight)).toBe(200);
  });

  test('compact mode hides secondary values but keeps humidity, sun and wind speed', async ({ page }) => {
    await mount(page, { mode: 'compact', show_dew_point: true, show_visibility: true });
    const text = await page.locator('meteo-nexa-card .attributes').innerText();
    expect(text).toContain('65');
    expect(text).not.toContain('hPa');
    await page.evaluate(() => card.setConfig({ entity: 'weather.home', mode: 'detailed' }));
    await expect(page.locator('meteo-nexa-card .attributes')).toContainText('hPa');
  });

  test('auto mode follows the card width', async ({ page }) => {
    await mount(page, { mode: 'auto', compact_width: 400 });
    expect(await page.evaluate(() => card.compact)).toBe(false);
    await page.evaluate(() => { document.querySelector('#card-container').style.width = '300px'; });
    await expect.poll(() => page.evaluate(() => card.compact)).toBe(true);
    await page.evaluate(() => { document.querySelector('#card-container').style.width = '600px'; });
    await expect.poll(() => page.evaluate(() => card.compact)).toBe(false);
  });

  test('default mode stays detailed and invalid modes are rejected', async ({ page }) => {
    await mount(page);
    expect(await page.evaluate(() => card.compact)).toBe(false);
    expect(await page.evaluate(() => { try { card.setConfig({ entity: 'weather.home', mode: 'huge' }); return 'ok'; } catch (e) { return e.message; } }))
      .toContain('Mode must be');
  });

  test('title attribute is only set when configured; accent colour reaches the card', async ({ page }) => {
    await mount(page);
    expect(await page.evaluate(() => card.shadowRoot.querySelector('ha-card').getAttribute('header'))).toBe(null);
    await page.evaluate(() => card.setConfig({ entity: 'weather.home', title: 'Home', accent_color: '#ff00aa' }));
    await expect.poll(() => page.evaluate(() => card.shadowRoot.querySelector('ha-card').getAttribute('header'))).toBe('Home');
    expect(await page.evaluate(() => card.shadowRoot.querySelector('.card').style.getPropertyValue('--mn-accent'))).toBe('#ff00aa');
  });
});

test.describe('forecast ranges and switching', () => {
  test('daily/hourly switch changes the subscription and the chart', async ({ page }) => {
    await mount(page, { forecast: { show_toggle: true, disable_animation: true } });
    await expect(page.locator('meteo-nexa-card .chip')).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Daily' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Hourly' }).click();
    await expect(page.getByRole('button', { name: 'Hourly' })).toHaveAttribute('aria-pressed', 'true');
    await page.waitForFunction(() => harness.subscriptions.some(item => item.message.forecast_type === 'hourly'));
    expect(await page.evaluate(() => card.forecastType)).toBe('hourly');
    await expect.poll(() => page.evaluate(() => card.forecastChart?.options.plugins.mnNow.enabled)).toBe(true);
    expect(await page.evaluate(() => harness.subscriptions[0].unsubscribed)).toBe(1);
    await page.getByRole('button', { name: 'Daily' }).click();
    await expect.poll(() => page.evaluate(() => card.forecastType)).toBe('daily');
  });

  test('no switch without both forecast types or when disabled', async ({ page }) => {
    await mount(page);
    await expect(page.locator('meteo-nexa-card .chip')).toHaveCount(0);
    await page.evaluate(() => { hass.states['weather.home'].attributes.supported_features = 1; card.setConfig({ entity: 'weather.home', forecast: { show_toggle: true } }); card.hass = { ...hass }; });
    await expect(page.locator('meteo-nexa-card .chip')).toHaveCount(0);
  });

  test('auto-rotation alternates between daily and hourly and is cleaned up', async ({ page }) => {
    await mount(page, { forecast: { show_toggle: true, auto_rotate_seconds: 1, disable_animation: true } });
    await expect.poll(() => page.evaluate(() => card.forecastType), { timeout: 5000 }).toBe('hourly');
    await expect.poll(() => page.evaluate(() => card.forecastType), { timeout: 5000 }).toBe('daily');
    await page.evaluate(() => card.remove());
    expect(await page.evaluate(() => card._rotateTimer)).toBe(null);
  });

  test('hourly range limits the entries to the chosen hours', async ({ page }) => {
    await mount(page, { forecast: { type: 'hourly', hours: 6, disable_animation: true } });
    await expect.poll(() => page.evaluate(() => card.forecastChart.data.labels.length)).toBe(7);
  });

  test('daily range limits the number of days', async ({ page }) => {
    await mount(page, { forecast: { days: 3, disable_animation: true } });
    await expect.poll(() => page.evaluate(() => card.forecastChart.data.labels.length)).toBe(3);
  });

  test('48 hourly values: chart shows all, icon and wind rows are dropped to stay readable', async ({ page }) => {
    await mount(page, { forecast: { type: 'hourly', hours: 48, disable_animation: true } });
    await page.evaluate(`harness.subscriptions[0].callback({ forecast: ${hourlyItems(49)} })`);
    await expect.poll(() => page.evaluate(() => card.forecastChart.data.labels.length)).toBe(49);
    await expect(page.locator('meteo-nexa-card .forecast-item')).toHaveCount(0);
    await expect(page.locator('meteo-nexa-card .wind-detail')).toHaveCount(0);
    await expect(page.locator('meteo-nexa-card canvas')).toBeVisible();
  });
});

test.describe('interactive chart', () => {
  test('index interaction, crosshair and now marker are on by default', async ({ page }) => {
    await mount(page, { forecast: { type: 'hourly', disable_animation: true } });
    const options = await page.evaluate(() => ({
      mode: card.forecastChart.options.interaction.mode, intersect: card.forecastChart.options.interaction.intersect,
      crosshair: card.forecastChart.options.plugins.mnCrosshair.enabled, now: card.forecastChart.options.plugins.mnNow.enabled,
      events: card.forecastChart.options.events,
    }));
    expect(options).toMatchObject({ mode: 'index', intersect: false, crosshair: true, now: true });
    expect(options.events).toContain('touchmove');
    await page.evaluate(() => card.setConfig({ entity: 'weather.home', forecast: { type: 'hourly', interactive: false, show_now_marker: false } }));
    await expect.poll(() => page.evaluate(() => card.forecastChart?.options.interaction.mode)).toBe('nearest');
    expect(await page.evaluate(() => card.forecastChart.options.plugins.mnNow.enabled)).toBe(false);
  });

  test('hovering a slot draws a tooltip with temperature, rain, wind and condition', async ({ page }) => {
    await mount(page, { forecast: { type: 'hourly', disable_animation: true, show_probability: true } });
    const box = await page.locator('meteo-nexa-card canvas').boundingBox();
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.mouse.move(box.x + box.width * 0.52, box.y + box.height * 0.5);
    await expect.poll(() => page.evaluate(() => card.forecastChart.tooltip.getActiveElements().length)).toBeGreaterThan(0);
    const lines = await page.evaluate(() => {
      const body = card.forecastChart.tooltip.body.flatMap(item => item.lines);
      const after = card.forecastChart.tooltip.afterBody;
      return { body, after };
    });
    expect(lines.body.some(line => line.includes('°C'))).toBe(true);
    expect(lines.after.some(line => line.startsWith('Wind:'))).toBe(true);
  });

  test('tooltip details name the direction, convert units and add gusts', async ({ page }) => {
    await mount(page, { units: { speed: 'm/s' }, forecast: { type: 'hourly', disable_animation: true } });
    const lines = await page.evaluate(() => card.tooltipDetails({ condition: 'rainy', humidity: 71.6, wind_speed: 36, wind_gust_speed: 72, wind_bearing: 'WNW' }));
    expect(lines).toEqual(['Rainy', 'Humidity: 72 %', 'Wind: 10 m/s W-NW', 'Gusts: 20 m/s']);
  });

  test('probability line, wind lines, temperature range fill and comfort colours add datasets and options', async ({ page }) => {
    await mount(page, { forecast: { type: 'hourly', disable_animation: true, show_probability_line: true, show_wind_in_chart: true,
      fill_temperature_range: true, temperature_colors: 'comfort', temperature_line: 'dashed' } });
    const info = await page.evaluate(() => ({
      kinds: card.forecastChart.data.datasets.map(dataset => dataset.mnKind), fill: card.forecastChart.data.datasets[0].fill,
      segment: typeof card.forecastChart.data.datasets[0].segment.borderColor, dash: card.forecastChart.data.datasets[0].borderDash,
      axes: Object.keys(card.forecastChart.options.scales),
    }));
    expect(info.kinds).toEqual(['high', 'low', 'precip', 'probability', 'wind', 'gust']);
    expect(info.fill).toBe('+1');
    expect(info.segment).toBe('function');
    expect(info.dash).toEqual([6, 4]);
    expect(info.axes).toEqual(expect.arrayContaining(['ProbAxis', 'WindAxis']));
  });

  test('comfort segment colours differ between cold and warm', async ({ page }) => {
    await mount(page, { forecast: { disable_animation: true, temperature_colors: 'comfort' } });
    const colours = await page.evaluate(() => {
      const segment = card.forecastChart.data.datasets[0].segment.borderColor;
      return [segment({ p0: { parsed: { y: -5 } }, p1: { parsed: { y: -3 } } }), segment({ p0: { parsed: { y: 30 } }, p1: { parsed: { y: 32 } } })];
    });
    expect(colours[0]).not.toBe(colours[1]);
  });

  test('compact precipitation labels drop the unit and hide overlapping values', async ({ page }) => {
    await mount(page, { forecast: { disable_animation: true, compact_precipitation_labels: true } });
    const result = await page.evaluate(() => {
      const labels = card.forecastChart.data.datasets[2].datalabels;
      const context = { dataset: { data: [1.234] }, dataIndex: 0 };
      return { display: labels.display(context), text: labels.formatter(1.234, context), zero: labels.display({ dataset: { data: [0] }, dataIndex: 0 }) };
    });
    expect(result).toEqual({ display: 'auto', text: '1.2', zero: false });
  });

  test('night shading marks slots outside sunrise and sunset', async ({ page }) => {
    await mount(page, { forecast: { type: 'hourly', night_shading: true, disable_animation: true } });
    await page.evaluate(() => {
      const at = hour => { const date = new Date(); date.setHours(hour, 0, 0, 0); return date.toISOString(); };
      hass.states['sun.sun'].attributes.next_rising = at(6);
      hass.states['sun.sun'].attributes.next_setting = at(18);
      card.hass = { ...hass };
      harness.subscriptions[0].callback({ forecast: [2, 12, 22].map(hour => ({ datetime: at(hour), temperature: 10, condition: 'cloudy' })) });
    });
    await expect.poll(() => page.evaluate(() => card.forecastChart?.options.plugins.mnNight.night)).toEqual([true, false, true]);
  });

  test('server time zone decides weekday names and hours', async ({ page }) => {
    await mount(page, { forecast: { disable_animation: true } });
    const result = await page.evaluate(() => {
      hass.locale = { language: 'en', time_zone: 'server' };
      hass.config = { ...hass.config, time_zone: 'Pacific/Pago_Pago' };
      card.hass = { ...hass };
      harness.subscriptions[0].callback({ forecast: [{ datetime: '2026-12-18T00:30:00+01:00', temperature: 5, condition: 'sunny' }] });
      return card.updateComplete.then(() => new Promise(resolve => setTimeout(() => resolve({
        tick: card.forecastChart.options.scales.x.ticks.callback(0),
        time: card.formatTime('2026-12-18T00:30:00+01:00', { hour12: false }),
        minutes: card.minutesOfDay('2026-12-18T00:30:00+01:00'),
      }), 50)));
    });
    expect(result.tick).toBe('THU');
    expect(result.time).toContain('12:30');
    expect(result.minutes).toBe(12 * 60 + 30);
  });

  test('an invalid server time zone is ignored', async ({ page }) => {
    await mount(page);
    expect(await page.evaluate(() => {
      hass.locale = { language: 'en', time_zone: 'server' };
      hass.config = { ...hass.config, time_zone: 'Mars/Olympus' };
      card.hass = { ...hass };
      return card.timeZone;
    })).toBeUndefined();
  });
});

test.describe('wind', () => {
  test('wind direction names, gusts and Beaufort colour appear under the arrows', async ({ page }) => {
    await mount(page, { forecast: { disable_animation: true, wind_warning: true, show_wind_direction_label: true, show_wind_gust: true, number_of_forecasts: 3 } });
    await page.evaluate(() => harness.subscriptions[0].callback({ forecast: [
      { datetime: new Date().toISOString(), temperature: 5, condition: 'windy', wind_speed: 70, wind_gust_speed: 95, wind_bearing: 'WNW' },
      { datetime: new Date(Date.now() + 86400000).toISOString(), temperature: 5, condition: 'windy', wind_speed: 5, wind_bearing: 'N' },
    ] }));
    await expect(page.locator('meteo-nexa-card .wind-detail')).toHaveCount(2);
    await expect(page.locator('meteo-nexa-card .wind-label').first()).toHaveText('W-NW');
    await expect(page.locator('meteo-nexa-card .wind-gust').first()).toContainText('95');
    await expect(page.locator('meteo-nexa-card .wind-icon').first()).toHaveAttribute('icon', 'hass:arrow-bottom-right');
    expect(await page.locator('meteo-nexa-card .wind-speed').first().getAttribute('style')).toContain('color');
    expect(await page.locator('meteo-nexa-card .wind-speed').nth(1).getAttribute('style')).toBeFalsy();
  });

  test('current wind and forecast use the configured unit, including Beaufort', async ({ page }) => {
    await mount(page, { units: { speed: 'Bft' }, forecast: { disable_animation: true } });
    await expect(page.locator('meteo-nexa-card .attributes')).toContainText('Bft');
    await expect(page.locator('meteo-nexa-card .wind-speed').first()).toHaveText('3');
  });
});

test.describe('hints', () => {
  test('rain hint is computed from hourly data, also when the card shows daily', async ({ page }) => {
    await mount(page, { show_hints: true });
    await page.waitForFunction(() => harness.subscriptions.length === 2);
    expect(await page.evaluate(() => harness.subscriptions.map(item => item.message.forecast_type).sort())).toEqual(['daily', 'hourly']);
    await expect(page.locator('meteo-nexa-card .hints li').first()).toContainText('Rain ends around');
  });

  test('hints can be switched off and do not subscribe', async ({ page }) => {
    await mount(page);
    await expect(page.locator('meteo-nexa-card .hints')).toHaveCount(0);
    expect(await page.evaluate(() => harness.subscriptions.length)).toBe(1);
  });

  test('compact mode shows at most two hints', async ({ page }) => {
    await mount(page, { mode: 'compact', show_hints: true, forecast: { type: 'hourly' } });
    await page.evaluate(`harness.subscriptions[0].callback({ forecast: ${hourlyItems(6, i => ({
      temperature: 15 - i * 3, precipitation: i === 2 ? 2 : 0, wind_gust_speed: 80 }))} })`);
    await expect.poll(() => page.locator('meteo-nexa-card .hints li').count()).toBe(2);
  });

  test('hint thresholds are configurable', async ({ page }) => {
    await mount(page, { show_hints: true, hint_options: { gust_kmh: 10 }, forecast: { type: 'hourly' } });
    await page.evaluate(`harness.subscriptions[0].callback({ forecast: ${hourlyItems(4, () => ({ wind_gust_speed: 20 }))} })`);
    await expect(page.locator('meteo-nexa-card .hints')).toContainText('Gusts up to 20 km/h');
  });
});

test.describe('warnings', () => {
  const dwd = { state: '3', attributes: {
    warning_count: 2, warning_1_name: 'Storm', warning_1_level: 3, warning_1_headline: 'Official storm warning',
    warning_1_end: new Date(Date.now() + 3 * 3600000).toISOString(),
    warning_2_name: 'Frost', warning_2_level: 1,
  } };

  test('warning banners show title, level and end time and open more info', async ({ page }) => {
    await mount(page, { warning_entities: ['sensor.dwd'] });
    await page.evaluate(state => { hass.states['sensor.dwd'] = state; card.hass = { ...hass }; window.opened = null;
      card.addEventListener('hass-more-info', event => { window.opened = event.detail.entityId; }); }, dwd);
    await expect(page.locator('meteo-nexa-card .warning')).toHaveCount(2);
    await expect(page.locator('meteo-nexa-card .warning.level-3')).toContainText('Official storm warning');
    await expect(page.locator('meteo-nexa-card .warning.level-3')).toContainText('Severe');
    await expect(page.locator('meteo-nexa-card .warning.level-3')).toContainText('until');
    await page.locator('meteo-nexa-card .warning.level-3').click();
    expect(await page.evaluate(() => window.opened)).toBe('sensor.dwd');
  });

  test('compact mode shows the most severe warning and a count; no warnings means no block', async ({ page }) => {
    await mount(page, { mode: 'compact', warning_entities: ['sensor.dwd'] });
    await expect(page.locator('meteo-nexa-card .warnings')).toHaveCount(0);
    await page.evaluate(state => { hass.states['sensor.dwd'] = state; card.hass = { ...hass }; }, dwd);
    await expect(page.locator('meteo-nexa-card .warning')).toHaveCount(1);
    await expect(page.locator('meteo-nexa-card .warning-more')).toContainText('+1 more warnings');
    await page.evaluate(() => { hass.states['sensor.dwd'] = { state: '0', attributes: {} }; card.hass = { ...hass }; });
    await expect(page.locator('meteo-nexa-card .warnings')).toHaveCount(0);
  });

  test('the card keeps working when the warning entity does not exist', async ({ page }) => {
    await mount(page, { warning_entities: ['sensor.missing'] });
    await expect(page.locator('meteo-nexa-card .warnings')).toHaveCount(0);
  });
});

test.describe('actions', () => {
  const watch = page => page.evaluate(() => { window.opened = []; card.addEventListener('hass-more-info', event => window.opened.push(event.detail.entityId)); });

  test('tap opens more info by default', async ({ page }) => {
    await mount(page);
    await watch(page);
    await page.locator('meteo-nexa-card .main').click();
    expect(await page.evaluate(() => window.opened)).toEqual(['weather.home']);
    await page.locator('meteo-nexa-card .conditions').click();
    expect(await page.evaluate(() => window.opened)).toEqual(['weather.home', 'weather.home']);
  });

  test('tap action can call a service with data', async ({ page }) => {
    await mount(page, { tap_action: { action: 'perform-action', perform_action: 'light.turn_on', data: { brightness: 5 } } });
    await watch(page);
    await page.locator('meteo-nexa-card .main').click();
    expect(await page.evaluate(() => hass.calls)).toEqual([{ domain: 'light', service: 'turn_on', data: { brightness: 5 }, target: undefined }]);
    expect(await page.evaluate(() => window.opened)).toEqual([]);
  });

  test('hold runs the hold action once and suppresses the tap', async ({ page }) => {
    await mount(page, { hold_action: { action: 'perform-action', perform_action: 'script.alarm' } });
    await watch(page);
    const main = page.locator('meteo-nexa-card .main');
    await main.dispatchEvent('pointerdown');
    await page.waitForTimeout(700);
    await main.dispatchEvent('pointerup');
    await main.dispatchEvent('click');
    expect(await page.evaluate(() => hass.calls.map(call => `${call.domain}.${call.service}`))).toEqual(['script.alarm']);
    expect(await page.evaluate(() => window.opened)).toEqual([]);
  });

  test('a short press does not trigger the hold action', async ({ page }) => {
    await mount(page, { hold_action: { action: 'perform-action', perform_action: 'script.alarm' } });
    await watch(page);
    const main = page.locator('meteo-nexa-card .main');
    await main.dispatchEvent('pointerdown');
    await main.dispatchEvent('pointerup');
    await main.dispatchEvent('click');
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => hass.calls.length)).toBe(0);
    expect(await page.evaluate(() => window.opened)).toEqual(['weather.home']);
  });

  test('double tap runs only the double tap action; a single tap waits briefly', async ({ page }) => {
    await mount(page, { double_tap_action: { action: 'toggle', entity: 'light.hall' } });
    await watch(page);
    const main = page.locator('meteo-nexa-card .main');
    await main.click({ clickCount: 2, delay: 30 });
    expect(await page.evaluate(() => hass.calls)).toEqual([{ domain: 'homeassistant', service: 'toggle', data: { entity_id: 'light.hall' }, target: undefined }]);
    expect(await page.evaluate(() => window.opened)).toEqual([]);
    await page.waitForTimeout(400);
    await main.click();
    await expect.poll(() => page.evaluate(() => window.opened)).toEqual(['weather.home']);
  });

  test('none disables an action and navigate changes the location', async ({ page }) => {
    await mount(page, { tap_action: { action: 'none' } });
    await watch(page);
    await page.locator('meteo-nexa-card .main').click();
    expect(await page.evaluate(() => window.opened)).toEqual([]);
    await page.evaluate(() => { window.located = null; window.addEventListener('location-changed', () => { window.located = location.pathname; });
      card.setConfig({ entity: 'weather.home', tap_action: { action: 'navigate', navigation_path: '/lovelace/weather' } }); });
    await page.locator('meteo-nexa-card .main').click();
    expect(await page.evaluate(() => window.located)).toBe('/lovelace/weather');
  });

  test('an empty action object falls back to the default', async ({ page }) => {
    await mount(page, { tap_action: {} });
    await watch(page);
    await page.locator('meteo-nexa-card .main').click();
    expect(await page.evaluate(() => window.opened)).toEqual(['weather.home']);
  });
});

test.describe('robustness', () => {
  test('missing wind bearing, unknown bearing text and absent units never break the rows', async ({ page }) => {
    await mount(page, { forecast: { disable_animation: true, show_wind_direction_label: true, number_of_forecasts: 3 } });
    await page.evaluate(() => { delete hass.states['weather.home'].attributes.wind_speed_unit; card.hass = { ...hass };
      harness.subscriptions[0].callback({ forecast: [
        { datetime: new Date().toISOString(), temperature: 3, condition: 'sunny', wind_speed: 4 },
        { datetime: new Date(Date.now() + 86400000).toISOString(), temperature: 3, condition: 'sunny', wind_speed: 'abc', wind_bearing: 'sideways' },
      ] }); });
    await expect(page.locator('meteo-nexa-card .wind-detail')).toHaveCount(2);
    await expect(page.locator('meteo-nexa-card')).not.toContainText('NaN');
    await expect(page.locator('meteo-nexa-card')).not.toContainText('undefined');
  });

  test('a forecast day without low temperature keeps the columns aligned', async ({ page }) => {
    await mount(page, { forecast: { disable_animation: true, number_of_forecasts: 3 } });
    await page.evaluate(() => harness.subscriptions[0].callback({ forecast: [
      { datetime: new Date().toISOString(), temperature: 5, templow: 1, condition: 'sunny' },
      { datetime: new Date(Date.now() + 86400000).toISOString(), temperature: 6, condition: 'sunny' },
      { datetime: new Date(Date.now() + 2 * 86400000).toISOString(), temperature: 7, templow: 3, condition: 'sunny' },
    ] }));
    await expect.poll(() => page.evaluate(() => card.forecastChart.data.datasets[1].data)).toEqual([1, null, 3]);
  });

  test('switching entity or type while a toggle is active does not leak subscriptions', async ({ page }) => {
    await mount(page, { forecast: { show_toggle: true } });
    await page.getByRole('button', { name: 'Hourly' }).click();
    await page.waitForFunction(() => harness.subscriptions.length === 2);
    await page.evaluate(() => card.remove());
    await expect.poll(() => page.evaluate(() => harness.subscriptions.filter(item => item.active).length)).toBe(0);
  });
});

test.describe('layout sizing', () => {
  test('card asks for automatic grid height and reports a card size that matches its height', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => window.ready);
    await page.evaluate(() => window.mount());
    const result = await page.evaluate(() => {
      const card = document.querySelector('meteo-nexa-card');
      return { grid: card.getGridOptions(), size: card.getCardSize(), height: card.getBoundingClientRect().height };
    });
    expect(result.grid.rows).toBe('auto');
    expect(result.size * 50).toBeGreaterThanOrEqual(result.height);
    expect(result.size * 50).toBeLessThan(result.height + 100);
  });
});
