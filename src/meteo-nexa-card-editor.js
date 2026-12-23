import { LitElement, html, css } from 'lit';
import locale from './locale.js';
import { translateEditor } from './editor-texts.js';
import { expandedTriggers, isViewOption, viewDefault } from './expanded.js';

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

/** Copy of `config` with the value at `parts` set (undefined removes it; empty parents are removed). */
function updateAt(config, parts, value) {
  const [head, ...rest] = parts;
  const next = { ...config };
  if (!rest.length) {
    if (value === undefined) delete next[head]; else next[head] = value;
  } else {
    const child = updateAt(isObject(config?.[head]) ? config[head] : {}, rest, value);
    if (Object.keys(child).length) next[head] = child; else delete next[head];
  }
  return next;
}

const MAIN_SWITCHES = [
  ['show_main', 'Show main section', true],
  ['show_temperature', 'Show temperature', true],
  ['show_current_condition', 'Show current condition', true],
  ['show_attributes', 'Show attributes', true],
  ['show_humidity', 'Show humidity', true],
  ['show_pressure', 'Show pressure', true],
  ['show_sun', 'Show sun', true],
  ['show_uv', 'Show UV index', true],
  ['show_wind_direction', 'Show wind direction', true],
  ['show_wind_speed', 'Show wind speed', true],
  ['show_feels_like', 'Show feels like temperature', false],
  ['show_description', 'Show description', false],
  ['show_dew_point', 'Show dew point', false],
  ['show_wind_gust_speed', 'Show wind gust speed', false],
  ['show_visibility', 'Show visibility', false],
  ['show_last_changed', 'Show when last data changed', false],
  ['use_12hour_format', 'Use 12-hour format', false],
  ['autoscroll', 'Autoscroll', false],
  ['show_time', 'Show current time', false],
  ['show_sun_elevation', 'Show sun elevation', false],
  ['show_moon', 'Show moon phase', false],
];
const ALTERNATE_SENSORS = [
  ['temp', 'Temperature'], ['feels_like', 'Feels like temperature'],
  ['description', 'Description'], ['press', 'Pressure'], ['humid', 'Humidity'],
  ['uv', 'UV index'], ['winddir', 'Wind bearing'], ['windspeed', 'Wind speed'],
  ['dew_point', 'Dew point'], ['wind_gust_speed', 'Wind gust speed'], ['visibility', 'Visibility'],
];

class MeteoNexaCardEditor extends LitElement {
  static properties = {
    hass: { attribute: false },
    _config: { state: true },
    currentPage: { state: true },
    scope: { state: true },
  };

  static styles = css`
    :host { display: block; color: var(--primary-text-color); font-family: inherit; }
    .fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
    label.field { display: flex; flex-direction: column; gap: 6px; margin: 8px 0; font-size: 14px; }
    input:not([type=checkbox]), select {
      box-sizing: border-box; width: 100%; min-height: 42px; padding: 8px;
      font: inherit; color: var(--primary-text-color, #222);
      background: var(--ha-color-form-background, var(--card-background-color, #fff));
      border: 1px solid var(--divider-color, #888); border-radius: 6px;
    }
    input[type=checkbox] { width: 20px; height: 20px; accent-color: var(--primary-color); }
    .toggle { display: flex; gap: 12px; align-items: center; min-height: 42px; }
    nav { display: flex; flex-wrap: wrap; gap: 8px; margin: 16px 0; }
    button {
      font: inherit; padding: 10px 12px; border: 1px solid var(--divider-color, #888);
      border-radius: 6px; background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #222); cursor: pointer;
    }
    button[aria-pressed=true] { color: var(--text-primary-color, #fff); background: var(--primary-color, #03a9f4); }
    :focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
    p { color: var(--secondary-text-color); }
  `;

  constructor() {
    super();
    this.currentPage = 'card';
    this.scope = 'card';
  }

  setConfig(config) {
    if (!config || typeof config !== 'object') throw new Error('Invalid configuration');
    this._config = config;
  }

  /** HA language of the editor UI (not the card's `locale` option). */
  get uiLanguage() {
    return this.hass?.locale?.language || this.hass?.language || 'en';
  }

  t(text) {
    return translateEditor(text, this.uiLanguage);
  }

  /** Config path of an option: the large view keeps its own copy below `expanded`. */
  path(key) {
    return this.scope === 'expanded' ? `expanded.${key}` : key;
  }

  read(path) {
    return path.split('.').reduce((object, part) => object?.[part], this._config);
  }

  /** Value shown in the editor. In the large view: own value, else view default, else inherited, else fallback. */
  value(key, fallback = '') {
    if (this.scope !== 'expanded') return this.read(key) ?? fallback;
    const own = this.read(`expanded.${key}`);
    if (own !== undefined) return own;
    if (isViewOption(key)) return viewDefault(key) ?? fallback;
    if (this.read('expanded.inherit') !== false) return this.read(key) ?? fallback;
    return fallback;
  }

  emit(config) {
    this._config = config;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
  }

  change(event, key) {
    const input = event.currentTarget;
    if (!input.checkValidity()) { input.reportValidity(); return; }
    let value = input.type === 'checkbox' ? input.checked : input.value;
    if (input.type === 'number' && value !== '') value = Number(value);
    this.emit(updateAt(this._config, this.path(key).split('.'), value === '' ? undefined : value));
  }

  field(key, rawLabel, fallback = '', type = 'text', min = 0, max = undefined, step = '1') {
    const label = this.t(rawLabel);
    return html`<label class="field">${label}
      <input name=${key} aria-label=${label} type=${type} .value=${String(this.value(key, fallback))}
        min=${min} max=${max ?? ''} step=${type === 'number' ? step : 'any'}
        @change=${event => this.change(event, key)}>
    </label>`;
  }

  select(key, rawLabel, options, fallback = '') {
    const label = this.t(rawLabel);
    const selected = String(this.value(key, fallback));
    return html`<label class="field">${label}
      <select name=${key} aria-label=${label} @change=${event => this.change(event, key)}>
        ${options.map(option => {
          const [value, text] = Array.isArray(option) ? option : [option, option];
          return html`<option value=${value} .selected=${String(value) === selected}>${this.t(text)}</option>`;
        })}
      </select>
    </label>`;
  }

  toggle(key, rawLabel, fallback = false) {
    const label = this.t(rawLabel);
    return html`<label class="toggle">
      <input name=${key} aria-label=${label} type="checkbox" .checked=${Boolean(this.value(key, fallback))}
        @change=${event => this.change(event, key)}>${label}
    </label>`;
  }

  renderMain() {
    return html`
      ${MAIN_SWITCHES.map(([key, label, fallback]) => this.toggle(key, label, fallback))}
      ${this.select('header_layout', 'Header layout', [['default', 'Default'], ['classic', 'Classic (compact)']], 'default')}
      ${this.value('show_last_changed', false) ? this.select('last_changed_source', 'Last changed source',
        [['changed', 'Condition changed'], ['updated', 'Any attribute changed'], ['reported', 'Last reported']], 'changed') : ''}
      ${this.value('show_sun', true) ? html`<div class="fields">
        ${this.field('sun_latitude', 'Sun latitude (empty = Home Assistant)', '', 'number', -90, 90, 'any')}
        ${this.field('sun_longitude', 'Sun longitude (empty = Home Assistant)', '', 'number', -180, 180, 'any')}
        ${this.field('sun_timezone', 'Sun time zone (for example Europe/Berlin)')}
      </div>` : ''}
      ${this.toggle('show_hour_leading_zero', 'Show leading zero in hours', true)}
      ${this.value('show_time', false) ? html`
        ${this.toggle('show_time_seconds', 'Show seconds')}
        ${this.toggle('show_day', 'Show day')}
        ${this.toggle('show_date', 'Show date')}
        <div class="fields">
          ${this.field('time_size', 'Time text size', 26, 'number', 1)}
          ${this.field('day_date_size', 'Day and date text size', 15, 'number', 1)}
        </div>` : ''}
      ${this.value('show_moon', false) ? html`
        ${this.toggle('show_moon_events', 'Show next full and new moon')}
        ${this.sensorField('moon', 'Moon phase sensor (optional, Moon integration)', 'moon-sensors', 'sensor.')}` : ''}
      ${this.toggle('animated_icons', 'Use animated icons')}
      ${this.value('animated_icons', false) ? this.select('icon_style', 'Icon style',
        [['style1', 'Style 1'], ['style2', 'Style 2']], 'style1') : ''}
      <div class="fields">
        ${this.field('accent_color', 'Accent colour (default #00dcc8)')}
        ${this.value('mode', 'detailed') === 'auto' ? this.field('compact_width', 'Compact below width (px)', 400, 'number', 100) : ''}
        ${this.field('icons_size', 'Icon size', 25, 'number', 1)}
        ${this.field('current_temp_size', 'Current temperature font size', 28, 'number', 1)}
        ${this.field('icons', 'Custom icon path')}
        ${this.select('locale', 'Language', [['', 'HA default'], ...Object.keys(locale).map(code => [code, code])])}
      </div>`;
  }

  renderForecast() {
    const weather = Object.keys(this.hass?.states || {}).filter(id => id.startsWith('weather.')).sort();
    return html`
      ${this.toggle('forecast.show_toggle', 'Show daily/hourly switch')}
      ${this.value('forecast.show_toggle', false) ? this.field('forecast.auto_rotate_seconds', 'Auto-rotate every (seconds, 0 = off)', 0, 'number') : ''}
      <div class="fields">
        ${this.select('forecast.hours', 'Hourly range', [['', 'Automatic (card width)'], ['12', '12 hours'], ['24', '24 hours'], ['48', '48 hours']], '')}
        ${this.field('forecast.days', 'Daily range (days, 0 = automatic)', 0, 'number')}
      </div>
      ${this.select('forecast.compare_entity', 'Comparison weather entity (second source)',
        [['', 'Select a weather entity'], ...weather])}
      ${this.sensorField('measured_temperature', 'Measured temperature sensor (compared with the forecast)', 'measured-sensors', 'sensor.')}
      ${this.toggle('forecast.show_table', 'Show forecast table')}
      ${this.toggle('forecast.zoom', 'Show zoom buttons')}
      ${this.toggle('forecast.condition_icons', 'Show condition icons', true)}
      ${this.toggle('forecast.show_wind_forecast', 'Show wind forecast', true)}
      ${this.toggle('forecast.wind_warning', 'Colour wind by Beaufort force')}
      ${this.toggle('forecast.show_wind_direction_label', 'Show wind direction names')}
      ${this.toggle('forecast.show_wind_gust', 'Show wind gusts in forecast')}
      ${this.toggle('forecast.compact_precipitation_labels', 'Compact precipitation labels')}
      ${this.toggle('forecast.highlight_today', 'Highlight today (daily forecast)')}
      ${this.toggle('forecast.round_temp', 'Round temperatures')}
      ${this.toggle('forecast.disable_animation', 'Disable chart animation')}
      ${this.select('forecast.precipitation_type', 'Precipitation type',
        [['rainfall', 'Rainfall'], ['probability', 'Probability']], 'rainfall')}
      ${this.value('forecast.precipitation_type', 'rainfall') === 'rainfall'
        ? this.toggle('forecast.show_probability', 'Show precipitation probability') : ''}
      <div class="fields">
        ${this.field('forecast.precip_bar_size', 'Precipitation bar size (%)', 100, 'number', 0, 100)}
        ${this.field('forecast.labels_font_size', 'Labels font size', 11, 'number', 1)}
        ${this.field('forecast.chart_height', 'Chart height', 180, 'number', 1)}
        ${this.field('forecast.number_of_forecasts', 'Number of forecasts (0 = automatic)', 0, 'number')}
      </div>`;
  }

  renderChart() {
    return html`
      ${this.toggle('forecast.interactive', 'Interactive chart (touch and hover)', true)}
      ${this.toggle('forecast.show_now_marker', 'Mark the current time (hourly)', true)}
      ${this.toggle('forecast.night_shading', 'Shade the night (hourly)')}
      ${this.toggle('forecast.fill_temperature_range', 'Fill between high and low temperature')}
      ${this.toggle('forecast.show_probability_line', 'Show precipitation probability as a line')}
      ${this.toggle('forecast.show_wind_in_chart', 'Show wind speed and gusts in the chart')}
      <div class="fields">
        ${this.select('forecast.temperature_colors', 'Temperature colours', [['classic', 'Classic (two colours)'], ['comfort', 'Comfort scale (6 steps)']], 'classic')}
        ${this.select('forecast.temperature_line', 'Temperature line', [['solid', 'Solid'], ['dashed', 'Dashed']], 'solid')}
        ${this.field('forecast.temperature1_color', 'High temperature colour', 'rgba(255, 152, 0, 1.0)')}
        ${this.field('forecast.temperature2_color', 'Low temperature colour', 'rgba(68, 115, 158, 1.0)')}
        ${this.field('forecast.precipitation_color', 'Precipitation colour', 'rgba(132, 209, 253, 1.0)')}
      </div>`;
  }

  changeList(event, key) {
    const list = event.currentTarget.value.split(',').map(item => item.trim()).filter(Boolean);
    this.emit(updateAt(this._config, this.path(key).split('.'), list.length ? list : undefined));
  }

  renderHints() {
    const sensors = Object.keys(this.hass?.states || {}).filter(id => /^(sensor|binary_sensor)\./.test(id)).sort();
    return html`
      ${this.toggle('show_hints', 'Show automatic weather hints')}
      <div class="fields">
        ${this.field('hint_options.temperature_drop', 'Hint: temperature change (degrees in 3 h)', 4, 'number', 1)}
        ${this.field('hint_options.gust_kmh', 'Hint: gusts from (km/h)', 50, 'number', 1)}
        ${this.field('hint_options.rain_lookahead_hours', 'Hint: rain look-ahead (hours)', 12, 'number', 1)}
      </div>
      <p>${this.t('Weather warnings (for example from the German Weather Service integration): enter one or more entity IDs, separated by commas.')}</p>
      <datalist id="warning-sensors">${sensors.map(id => html`<option value=${id}></option>`)}</datalist>
      <label class="field">${this.t('Warning entities')}
        <input name="warning_entities" aria-label=${this.t('Warning entities')} list="warning-sensors"
          .value=${(this.value('warning_entities', []) || []).join(', ')}
          @change=${event => this.changeList(event, 'warning_entities')}>
      </label>
      ${this.field('warnings_max', 'Maximum warnings shown', 3, 'number', 1)}`;
  }

  actionBlock(key, label) {
    const type = this.value(`${key}.action`, '');
    return html`
      <div class="fields">
        ${this.select(`${key}.action`, label, [['', 'Default'], ['none', 'None'], ['more-info', 'More info'],
          ...(this.scope === 'card' ? [['expand', 'Open large view']] : []), ['navigate', 'Navigate'],
          ['url', 'Open URL'], ['toggle', 'Toggle'], ['perform-action', 'Perform action']], '')}
        ${type === 'navigate' ? this.field(`${key}.navigation_path`, `${this.t(label)}: ${this.t('path')}`) : ''}
        ${type === 'url' ? this.field(`${key}.url_path`, `${this.t(label)}: ${this.t('URL')}`) : ''}
        ${type === 'perform-action' ? this.field(`${key}.perform_action`, `${this.t(label)}: ${this.t('action (domain.service)')}`) : ''}
      </div>`;
  }

  renderActions() {
    return html`
      <p>${this.t('Actions apply to the current weather section and the forecast icon row. Default: tap opens more info.')}</p>
      ${this.actionBlock('tap_action', 'Tap action')}
      ${this.actionBlock('hold_action', 'Hold action')}
      ${this.actionBlock('double_tap_action', 'Double tap action')}`;
  }

  /** Entity input with suggestions (datalist) for sensor-like entities. */
  sensorField(key, rawLabel, listId, prefix) {
    const label = this.t(rawLabel);
    const ids = Object.keys(this.hass?.states || {}).filter(id => prefix.some?.(item => id.startsWith(item)) ?? id.startsWith(prefix)).sort();
    return html`
      <datalist id=${listId}>${ids.map(id => html`<option value=${id}></option>`)}</datalist>
      <label class="field">${label}
        <input name=${key} aria-label=${label} list=${listId} .value=${String(this.value(key, ''))}
          @change=${event => this.change(event, key)}>
      </label>`;
  }

  renderAir() {
    const prefixes = ['sensor.', 'air_quality.'];
    return html`
      <div class="fields">
        ${this.sensorField('air_quality', 'Air quality entity or AQI sensor', 'air-main', prefixes)}
        ${this.select('aqi_scale', 'AQI scale', [['eu', 'European (EAQI)'], ['us', 'US (AQI)']], 'eu')}
        ${this.sensorField('pm25', 'Fine dust PM2.5 sensor', 'air-pm25', 'sensor.')}
        ${this.sensorField('pm10', 'Fine dust PM10 sensor', 'air-pm10', 'sensor.')}
        ${this.sensorField('ozone', 'Ozone sensor', 'air-ozone', 'sensor.')}
        ${this.sensorField('no2', 'Nitrogen dioxide sensor', 'air-no2', 'sensor.')}
        ${this.sensorField('so2', 'Sulphur dioxide sensor', 'air-so2', 'sensor.')}
      </div>
      <label class="field">${this.t('Pollen sensors (separated by commas)')}
        <input name="pollen" aria-label=${this.t('Pollen sensors (separated by commas)')}
          .value=${(this.value('pollen', []) || []).join(', ')}
          @change=${event => this.changeList(event, 'pollen')}>
      </label>
      ${this.toggle('show_air_quality_details', 'Show air quality details')}`;
  }

  renderAlternate() {
    const sensors = Object.keys(this.hass?.states || {}).filter(id => id.startsWith('sensor.')).sort();
    return html`
      <p>${this.t('Leave a field empty to use the weather entity. Enter a sensor entity ID or select a suggestion.')}</p>
      <datalist id="sensors">${sensors.map(id => html`<option value=${id}></option>`)}</datalist>
      ${this.field('description_attribute', 'Description attribute (for example content)')}
      <div class="fields">${ALTERNATE_SENSORS.map(([key, label]) => html`
        <label class="field">${this.t(label)}
          <input name=${key} aria-label=${this.t(label)} list="sensors" .value=${this.value(key)}
            @change=${event => this.change(event, key)}>
        </label>`)}</div>`;
  }

  setTrigger(name, on) {
    const current = expandedTriggers(this._config);
    const list = ['icon', 'double_tap'].filter(item => item === name ? on : current.includes(item));
    this.emit(updateAt(this._config, ['expanded', 'trigger'], list));
  }

  renderLargeViewControls() {
    const triggers = expandedTriggers(this._config);
    const label = text => this.t(text);
    return html`
      <p>${label('The large view has its own settings. Fields left empty follow the small card unless inheriting is switched off.')}</p>
      <label class="toggle"><input name="expanded.icon" aria-label=${label('Show expand icon')} type="checkbox"
        .checked=${triggers.includes('icon')}
        @change=${event => this.setTrigger('icon', event.currentTarget.checked)}>${label('Show expand icon')}</label>
      <label class="toggle"><input name="expanded.double_tap" aria-label=${label('Open on double click or double tap')} type="checkbox"
        .checked=${triggers.includes('double_tap')}
        @change=${event => this.setTrigger('double_tap', event.currentTarget.checked)}>${label('Open on double click or double tap')}</label>
      <label class="toggle"><input name="expanded.inherit" aria-label=${label('Inherit unset options from the small card')} type="checkbox"
        .checked=${this._config.expanded?.inherit !== false}
        @change=${event => this.emit(updateAt(this._config, ['expanded', 'inherit'], event.currentTarget.checked ? undefined : false))}>${label('Inherit unset options from the small card')}</label>`;
  }

  render() {
    if (!this._config) return html``;
    const entities = Object.keys(this.hass?.states || {}).filter(id => id.startsWith('weather.')).sort();
    const selected = this.value('entity');
    if (selected && !entities.includes(selected)) entities.unshift(selected);
    const pages = [['card', 'Main'], ['forecast', 'Forecast'], ['chart', 'Chart'], ['hints', 'Hints and warnings'], ['air', 'Air quality'],
      ['actions', 'Actions'], ['units', 'Units'], ['alternate', 'Alternate entities']];
    const large = this.scope === 'expanded';
    return html`
      <nav aria-label=${this.t('Large view')}>
        ${[['card', 'Small card'], ['expanded', 'Large view']].map(([scope, text]) => html`
          <button type="button" name=${`scope-${scope}`} aria-pressed=${this.scope === scope}
            @click=${() => { this.scope = scope; }}>${this.t(text)}</button>`)}
      </nav>
      ${large ? this.renderLargeViewControls() : ''}
      <div class="fields">
        ${large ? '' : this.select('entity', 'Weather entity', [['', 'Select a weather entity'], ...entities])}
        ${this.field('title', 'Title')}
        ${this.select('mode', 'Layout', [['detailed', 'Detailed'], ['compact', 'Compact'], ['auto', 'Automatic (by card width)']], 'detailed')}
        ${this.select('forecast.type', 'Forecast type', [['daily', 'Daily'], ['hourly', 'Hourly']], 'daily')}
        ${this.select('forecast.style', 'Chart style', [['style1', 'Style 1'], ['style2', 'Style 2']], 'style1')}
      </div>
      <nav aria-label=${this.t('Settings pages')}>${pages.map(([page, label]) => html`
        <button type="button" aria-pressed=${this.currentPage === page}
          @click=${() => { this.currentPage = page; }}>${this.t(label)}</button>`)}</nav>
      ${this.currentPage === 'card' ? this.renderMain() : ''}
      ${this.currentPage === 'forecast' ? this.renderForecast() : ''}
      ${this.currentPage === 'chart' ? this.renderChart() : ''}
      ${this.currentPage === 'hints' ? this.renderHints() : ''}
      ${this.currentPage === 'air' ? this.renderAir() : ''}
      ${this.currentPage === 'actions' ? this.renderActions() : ''}
      ${this.currentPage === 'units' ? html`<div class="fields">
        ${this.select('units.pressure', 'Pressure unit', ['hPa', 'mmHg', 'inHg'], 'hPa')}
        ${this.select('units.speed', 'Wind speed unit', [['', 'Weather entity default'], 'km/h', 'm/s', 'Bft', 'mph'])}
      </div>` : ''}
      ${this.currentPage === 'alternate' ? this.renderAlternate() : ''}
    `;
  }
}

customElements.define('meteo-nexa-card-editor', MeteoNexaCardEditor);
