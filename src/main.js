import animatedIcons from 'virtual:weather-icons';
import locale from './locale.js';
import CARD_VERSION from 'virtual:card-version';
import {
  weatherIcons,
  weatherIconsDay,
  weatherIconsNight,
  WeatherEntityFeature
} from './const.js';
import {LitElement, html, nothing} from 'lit';
import {ifDefined} from 'lit/directives/if-defined.js';
import './meteo-nexa-card-editor.js';
import {Chart, registerables} from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import {actionHandlers} from './actions.js';
import {computeHints} from './hints.js';
import {parseWarnings} from './warnings.js';
import {crosshairPlugin, nowPlugin, nightPlugin, todayPlugin} from './plugins.js';
import {computeSun, coordinate} from './sun.js';
import {extraRowValues, headerValues, todayIndex} from './extras.js';
import {
  beaufortColor, comfortColor, compassIndex, convertPressure, convertSpeed,
  speedToKmh, windArrowIcon,
} from './units.js';
import {cardStyles} from './styles.js';
import {ExpandedView, buildExpandedConfig, expandedOptions, expandedTriggers} from './expanded.js';
import {MOON_ICONS, MOON_PHASE_KEYS, moonPhase, nextMoonEvents, phaseFromSensor} from './moon.js';
import {aqiLevel, readAir} from './air.js';
import {alignForecast} from './compare.js';
import {measuredDeviation} from './measured.js';
Chart.register(...registerables, ChartDataLabels, crosshairPlugin, nowPlugin, nightPlugin, todayPlugin);

const MODES = ['detailed', 'compact', 'auto'];
const LAST_CHANGED_SOURCES = ['changed', 'updated', 'reported'];
const BRAND_ACCENT = '#00dcc8';
const DENSE_FORECAST = 14;

function validateConfig(config) {
  if (!config || typeof config.entity !== 'string' || !config.entity.startsWith('weather.')) {
    throw new Error('Please, define a weather entity in the card config');
  }
  if (config.forecast?.type && !['daily', 'hourly'].includes(config.forecast.type)) {
    throw new Error('Forecast type must be daily or hourly');
  }
  if (config.mode && !MODES.includes(config.mode)) {
    throw new Error('Mode must be detailed, compact or auto');
  }
  const compare = config.forecast?.compare_entity;
  if (compare !== undefined && compare !== '' && (typeof compare !== 'string' || !compare.startsWith('weather.'))) {
    throw new Error('forecast.compare_entity must be a weather entity');
  }
  if (config.aqi_scale && !['eu', 'us'].includes(config.aqi_scale)) {
    throw new Error('aqi_scale must be eu or us');
  }
  if (config.last_changed_source && !LAST_CHANGED_SOURCES.includes(config.last_changed_source)) {
    throw new Error('last_changed_source must be changed, updated or reported');
  }
  if (config.header_layout && !['default', 'classic'].includes(config.header_layout)) {
    throw new Error('header_layout must be default or classic');
  }
  const latitude = coordinate(config.sun_latitude, 90);
  const longitude = coordinate(config.sun_longitude, 180);
  const given = value => value !== undefined && value !== null && value !== '';
  if ((given(config.sun_latitude) && latitude === undefined) || (given(config.sun_longitude) && longitude === undefined)) {
    throw new Error('sun_latitude must be between -90 and 90 and sun_longitude between -180 and 180');
  }
  if ((latitude === undefined) !== (longitude === undefined)) {
    throw new Error('sun_latitude and sun_longitude must be set together');
  }
  for (const key of ['extra_rows', 'extra_values']) {
    const list = key === 'extra_rows' ? config.forecast?.extra_rows : config[key];
    if (list !== undefined && list !== null && (!Array.isArray(list)
      || list.some(row => !(typeof row === 'string' && key === 'extra_values') && typeof row?.entity !== 'string'))) {
      throw new Error(`${key === 'extra_rows' ? 'forecast.extra_rows' : key} must be a list with an entity in each entry`);
    }
  }
}

function withAlpha(color, alpha) {
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(color || '');
  if (rgb) return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`;
  const hex = /^#([0-9a-f]{6})$/i.exec(color || '');
  if (hex) {
    const value = parseInt(hex[1], 16);
    return `rgba(${value >> 16}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
  }
  return `rgba(128, 128, 128, ${alpha})`;
}

class MeteoNexaCard extends LitElement {

static styles = cardStyles;

static getConfigElement() {
  return document.createElement("meteo-nexa-card-editor");
}

static getStubConfig(hass, unusedEntities, allEntities) {
  let entity = (unusedEntities || []).find((eid) => eid.split(".")[0] === "weather");
  if (!entity) {
    entity = (allEntities || Object.keys(hass.states)).find((eid) => eid.split(".")[0] === "weather");
  }
  return {
    entity,
    mode: 'auto',
    show_main: true,
    show_temperature: true,
    show_current_condition: true,
    show_attributes: true,
    show_time: false,
    show_time_seconds: false,
    show_day: false,
    show_date: false,
    show_humidity: true,
    show_pressure: true,
    show_wind_direction: true,
    show_wind_speed: true,
    show_sun: true,
    show_feels_like: false,
    show_dew_point: false,
    show_wind_gust_speed: false,
    show_visibility: false,
    show_last_changed: false,
    use_12hour_format: false,
    icons_size: 25,
    animated_icons: false,
    icon_style: 'style1',
    autoscroll: false,
    forecast: {
      precipitation_type: 'rainfall',
      show_probability: false,
      labels_font_size: '11',
      precip_bar_size: '100',
      style: 'style1',
      show_wind_forecast: true,
      condition_icons: true,
      round_temp: false,
      type: 'daily',
      number_of_forecasts: '0',
      disable_animation: false,
    },
  };
}

  static get properties() {
    return {
      _hass: {},
      config: {},
      language: {},
      sun: {type: Object},
      weather: {type: Object},
      temperature: {type: Object},
      humidity: {type: Object},
      pressure: {type: Object},
      windSpeed: {type: Object},
      windDirection: {},
      forecastItems: {type: Number},
      forecasts: { type: Array },
      hourlyForecasts: { type: Array },
      forecastError: { type: String },
      _typeOverride: { state: true },
      _compact: { state: true },
      _warnings: { state: true },
      _air: { state: true },
      _zoom: { state: true },
      compareForecasts: { type: Array },
    };
  }

setConfig(config) {
  validateConfig(config);
  if (config.expanded !== undefined && config.expanded !== null && typeof config.expanded !== 'boolean'
    && !expandedOptions(config)) {
    throw new Error('expanded must be true, false or an object with options of the large view');
  }
  if (expandedOptions(config)) validateConfig(buildExpandedConfig(config));
  this._rawConfig = config;
  const cardConfig = {
    mode: 'detailed',
    compact_width: 400,
    icons_size: 25,
    animated_icons: false,
    icon_style: 'style1',
    current_temp_size: 28,
    time_size: 26,
    day_date_size: 15,
    show_feels_like: false,
    show_dew_point: false,
    show_wind_gust_speed: false,
    show_visibility: false,
    show_last_changed: false,
    show_description: false,
    show_hints: false,
    show_sun_elevation: false,
    ...config,
    forecast: {
      precipitation_type: 'rainfall',
      show_probability: false,
      labels_font_size: 11,
      chart_height: 180,
      precip_bar_size: 100,
      style: 'style1',
      temperature1_color: 'rgba(255, 152, 0, 1.0)',
      temperature2_color: 'rgba(68, 115, 158, 1.0)',
      precipitation_color: 'rgba(132, 209, 253, 1.0)',
      condition_icons: true,
      show_wind_forecast: true,
      round_temp: false,
      type: 'daily',
      number_of_forecasts: '0',
      '12hourformat': false,
      interactive: true,
      show_now_marker: true,
      compare_color: 'rgba(171, 130, 255, 1.0)',
      ...config.forecast,
    },
    units: {
      pressure: 'hPa',
      ...config.units,
    }
  };

  cardConfig.units.speed = config.speed ? config.speed : cardConfig.units.speed;

  this._userForecast = { ...(config.forecast || {}) };
  this._typeOverride = null;
  this._zoom = { start: 0, count: 0 };
  this._mainActions?.cleanup();
  this._rowActions?.cleanup();
  this._mainActions = actionHandlers(this, { tap: { action: 'more-info' } });
  this._rowActions = actionHandlers(this, { tap: { action: 'more-info' } });
  this.config = cardConfig;
  if (this._hass) this.hass = this._hass;
  this._expanded?.reconfigure();
}

set hass(hass) {
  this._hass = hass;
  if (!this.config) return;
  this.language = this.config.locale || hass.locale?.language || hass.selectedLanguage || hass.language || 'en';
  this.sun = this.resolveSun(hass);
  this.weather = hass.states[this.config.entity] || null;
  const attributes = this.weather?.attributes || {};
  this.unitSpeed = this.config.units.speed || attributes.wind_speed_unit;
  this.unitPressure = this.config.units.pressure || attributes.pressure_unit;
  this.unitVisibility = this.config.units.visibility || attributes.visibility_unit;
  const value = (option, attribute, numeric = true) => {
    const sensor = this.config[option] ? hass.states[this.config[option]] : null;
    const raw = this.config[option] ? sensor?.state : attributes[attribute];
    if (raw == null || raw === '' || raw === 'unknown' || raw === 'unavailable') return undefined;
    return numeric ? (Number.isFinite(Number(raw)) ? Number(raw) : undefined) : raw;
  };
  this.temperature = value('temp', 'temperature');
  this.humidity = value('humid', 'humidity');
  this.pressure = value('press', 'pressure');
  this.uv_index = value('uv', 'uv_index');
  this.windSpeed = value('windspeed', 'wind_speed');
  const windDirection = value('winddir', 'wind_bearing', false);
  this.windDirection = windDirection == null || Number.isNaN(Number(windDirection))
    ? windDirection : Number(windDirection);
  this.feels_like = value('feels_like', 'apparent_temperature');
  this.dew_point = value('dew_point', 'dew_point');
  this.wind_gust_speed = value('wind_gust_speed', 'wind_gust_speed');
  this.visibility = value('visibility', 'visibility');
  this.description = this.readDescription(hass, value);
  this.moonSensor = this.config.moon ? hass.states[this.config.moon]?.state : undefined;
  const air = readAir(hass.states, this.config);
  if (JSON.stringify(air) !== JSON.stringify(this._air || null)) this._air = air;
  const warnings = this.config.warning_entities?.length
    ? parseWarnings(hass.states, this.config.warning_entities) : [];
  if (JSON.stringify(warnings) !== JSON.stringify(this._warnings || [])) this._warnings = warnings;
  this.subscribeForecastEvents();
  this._expanded?.sync();
}

get weatherAvailable() {
  return this.weather?.attributes && !['unavailable', 'unknown'].includes(this.weather.state);
}

/** Forecast type currently shown: runtime toggle first, then the configuration. */
get forecastType() {
  return this._typeOverride || this.config.forecast.type;
}

get compact() {
  return this._compact === true;
}

/** Forecast options with the compact-mode defaults applied (explicit user options always win). */
get ef() {
  const options = this.config.forecast;
  if (!this.compact) return options;
  const explicit = key => key in (this._userForecast || {});
  return {
    ...options,
    chart_height: explicit('chart_height') ? options.chart_height : Math.min(options.chart_height, 130),
    compact_precipitation_labels: explicit('compact_precipitation_labels') ? options.compact_precipitation_labels : true,
    show_wind_forecast: explicit('show_wind_forecast') ? options.show_wind_forecast : false,
  };
}

get accent() {
  return this.config?.accent_color || BRAND_ACCENT;
}

get timeZone() {
  const zone = this._hass?.locale?.time_zone === 'server' ? this._hass?.config?.time_zone : undefined;
  if (!zone) return undefined;
  if (this._validZone !== zone) {
    try { new Intl.DateTimeFormat('en', { timeZone: zone }); this._validZone = zone; } catch { this._validZone = null; }
  }
  return this._validZone === zone ? zone : undefined;
}

formatTime(value, options = {}) {
  const zero = this.config.show_hour_leading_zero;
  const text = new Date(value).toLocaleTimeString(this.language, {
    hour12: this.config.use_12hour_format, hour: zero === true ? '2-digit' : 'numeric', minute: 'numeric',
    timeZone: this.timeZone, ...options,
  });
  return zero === false ? text.replace(/(^|\D)0(\d(?::|\s|$))/, '$1$2') : text;
}

/** Time zone for the sun times when `sun_timezone` is set and valid. */
get sunZone() {
  const zone = this.config?.sun_timezone;
  if (!zone) return undefined;
  if (this._validSunZone?.zone !== zone) {
    let valid = true;
    try { new Intl.DateTimeFormat('en', { timeZone: zone }); } catch { valid = false; }
    this._validSunZone = { zone, valid };
  }
  return this._validSunZone.valid ? zone : undefined;
}

/**
 * Sun data in the shape of the sun entity. An own position (`sun_latitude`, `sun_longitude`) is calculated;
 * otherwise the sun entity is used, and without it the position of the Home Assistant home.
 */
resolveSun(hass) {
  const entity = hass.states['sun.sun'] || null;
  let latitude = coordinate(this.config.sun_latitude, 90);
  let longitude = coordinate(this.config.sun_longitude, 180);
  const custom = latitude !== undefined && longitude !== undefined;
  if (!custom) {
    if (entity) return entity;
    latitude = coordinate(hass.config?.latitude, 90);
    longitude = coordinate(hass.config?.longitude, 180);
    if (latitude === undefined || longitude === undefined) return null;
  }
  // Calculated at most every five minutes so the object (and the chart) stay unchanged in between.
  const key = `${latitude},${longitude},${Math.floor(Date.now() / 300000)}`;
  if (this._sunCache?.key !== key) this._sunCache = { key, value: computeSun(latitude, longitude) };
  return this._sunCache.value;
}

/** Description text: the state of the description entity, or an attribute of it or of the weather entity. */
readDescription(hass, value) {
  const attribute = this.config.description_attribute;
  if (!attribute) return value('description', 'description', false);
  const source = this.config.description ? hass.states[this.config.description] : this.weather;
  const raw = source?.attributes?.[attribute];
  return raw == null || raw === '' || typeof raw === 'object' ? undefined : String(raw);
}

minutesOfDay(value) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    hour: 'numeric', minute: 'numeric', hourCycle: 'h23', timeZone: this.timeZone,
  }).formatToParts(new Date(value));
  const get = type => Number(parts.find(part => part.type === type)?.value) || 0;
  return (get('hour') % 24) * 60 + get('minute');
}

supportsType(type) {
  return this.supportsFeature(type === 'hourly' ? WeatherEntityFeature.FORECAST_HOURLY : WeatherEntityFeature.FORECAST_DAILY);
}

/** Second weather entity for the comparison line, null when not configured or the same as the main entity. */
get compareEntity() {
  const id = this.config?.forecast?.compare_entity;
  return id && id !== this.config.entity ? id : null;
}

compareSupports(type) {
  const state = this._hass?.states?.[this.compareEntity];
  if (!state?.attributes || ['unavailable', 'unknown'].includes(state.state)) return false;
  const feature = type === 'hourly' ? WeatherEntityFeature.FORECAST_HOURLY : WeatherEntityFeature.FORECAST_DAILY;
  return ((state.attributes.supported_features || 0) & feature) !== 0;
}

subscribeForecastEvents() {
  const connection = this._hass?.connection;
  if (!this.isConnected || !connection || !this.config || !this.weatherAvailable) {
    this.unsubscribeForecastEvents();
    return;
  }
  const entity = this.config.entity;
  const type = this.forecastType;
  if (!this.supportsType(type)) {
    this.unsubscribeForecastEvents();
    this.forecastError = `This weather entity does not support ${type} forecasts.`;
    return;
  }
  // Requests are keyed by forecast type; the comparison source uses "cmp:<type>".
  const wanted = new Map([[type, entity]]);
  if ((this.config.show_hints || this.config.measured_temperature) && this.supportsType('hourly')) wanted.set('hourly', entity);
  if (this.compareEntity && this.compareSupports(type)) wanted.set(`cmp:${type}`, this.compareEntity);
  for (const [key, request] of this._requests) {
    if (!wanted.has(key) || request.connection !== connection || request.entity !== wanted.get(key)) this.unsubscribeType(key);
  }
  this.forecastError = '';
  for (const [key, wantedEntity] of wanted) {
    if (!this._requests.has(key)) this.subscribeType(key, connection, wantedEntity);
  }
  this.forecasts = this._requests.get(type)?.items || [];
  this.hourlyForecasts = this._requests.get('hourly')?.items || [];
  this.compareForecasts = this._requests.get(`cmp:${type}`)?.items || this._noCompare;
}

subscribeType(key, connection, entity) {
  const type = key.replace('cmp:', '');
  const request = { connection, entity, type, unsubscribe: null, items: [] };
  this._requests.set(key, request);
  // subscribeMessage can resolve after the card has disconnected or changed config.
  Promise.resolve().then(() => {
    if (this._requests.get(key) !== request) return;
    return connection.subscribeMessage(event => {
      if (this._requests.get(key) !== request || !this.isConnected) return;
      request.items = Array.isArray(event?.forecast) ? event.forecast.filter(item =>
        item && Number.isFinite(Date.parse(item.datetime))) : [];
      if (key === this.forecastType) { this.forecasts = request.items; this.forecastError = ''; }
      if (key === 'hourly') this.hourlyForecasts = request.items;
      if (key === `cmp:${this.forecastType}`) this.compareForecasts = request.items;
    }, { type: 'weather/subscribe_forecast', forecast_type: type, entity_id: entity });
  }).then(unsubscribe => {
    if (this._requests.get(key) === request) request.unsubscribe = unsubscribe;
    else if (typeof unsubscribe === 'function') unsubscribe();
  }).catch(() => {
    if (this._requests.get(key) !== request) return;
    this._requests.delete(key);
    if (key === this.forecastType) {
      this.forecastError = 'Forecast unavailable. Waiting for the next update to retry.';
      this.forecasts = [];
    }
  });
}

unsubscribeType(key) {
  const request = this._requests.get(key);
  this._requests.delete(key);
  if (request?.unsubscribe) request.unsubscribe();
}

unsubscribeForecastEvents() {
  for (const key of [...this._requests.keys()]) this.unsubscribeType(key);
  if (this.forecasts?.length) this.forecasts = [];
  if (this.hourlyForecasts?.length) this.hourlyForecasts = [];
  if (this.compareForecasts?.length) this.compareForecasts = this._noCompare;
}

supportsFeature(feature) {
  return ((this.weather?.attributes?.supported_features || 0) & feature) !== 0;
}

constructor() {
  super();
  this.forecasts = [];
  this.hourlyForecasts = [];
  this._noCompare = [];
  this.compareForecasts = this._noCompare;
  this.forecastError = '';
  this.forecastItems = 1;
  this._requests = new Map();
  this._typeOverride = null;
  this._compact = false;
  this._warnings = [];
  this._air = null;
  this._zoom = { start: 0, count: 0 };
  this._expanded = new ExpandedView(this);
}

/** Opens the large view (expand icon, double click, or the `expand` action). */
openExpanded() {
  this._expanded.open();
}

connectedCallback() {
  super.connectedCallback();
  this.updateComplete.then(() => {
    if (!this.isConnected) return;
    this.attachResizeObserver();
    this.measureCard();
    this.subscribeForecastEvents();
    this.syncClock();
    this.syncRotation();
    if (this.config?.autoscroll) this.autoscroll();
    this.drawChart();
  });
}

disconnectedCallback() {
  super.disconnectedCallback();
  this.detachResizeObserver();
  this.unsubscribeForecastEvents();
  this.cancelAutoscroll();
  clearInterval(this._clockTimer);
  this._clockTimer = null;
  clearInterval(this._rotateTimer);
  this._rotateTimer = null;
  this._mainActions?.cleanup();
  this._rowActions?.cleanup();
  this._expanded?.close();
  this.destroyChart();
}

attachResizeObserver() {
  const card = this.shadowRoot?.querySelector('ha-card');
  if (!card || card === this._observedCard) return;
  this.detachResizeObserver();
  this._observedCard = card;
  this.resizeObserver = new ResizeObserver(() => this.measureCard());
  this.resizeObserver.observe(card);
}

detachResizeObserver() {
  this.resizeObserver?.disconnect();
  this.resizeObserver = null;
  this._observedCard = null;
}

syncClock() {
  clearInterval(this._clockTimer);
  this._clockTimer = null;
  if (this.isConnected && this.config?.show_time && this.config.show_main !== false) {
    this._clockTimer = setInterval(() => this.updateClock(), 1000);
    this.updateClock();
  }
}

updateClock() {
  const now = new Date();
  const time = this.shadowRoot?.querySelector('#digital-clock');
  if (time) time.textContent = this.formatTime(now, this.config.show_time_seconds ? { second: 'numeric' } : {});
  const day = this.shadowRoot?.querySelector('.date-text.day');
  if (day) day.textContent = now.toLocaleDateString(this.language, { weekday: 'long', timeZone: this.timeZone }).toUpperCase();
  const date = this.shadowRoot?.querySelector('.date-text.date');
  if (date) date.textContent = now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: this.timeZone });
}

/** Runtime switch between daily and hourly. A user click restarts the auto-rotation timer. */
selectType(type, byUser = false) {
  if (!this.supportsType(type) || type === this.forecastType) return;
  this._typeOverride = type;
  this._zoom = { start: 0, count: 0 };
  this.forecasts = this._requests.get(type)?.items || [];
  this.subscribeForecastEvents();
  if (byUser) this.syncRotation();
}

get canToggle() {
  return this.weatherAvailable && this.supportsType('daily') && this.supportsType('hourly');
}

syncRotation() {
  clearInterval(this._rotateTimer);
  this._rotateTimer = null;
  const seconds = Number(this.config?.forecast?.auto_rotate_seconds) || 0;
  if (!this.isConnected || seconds <= 0 || !this.canToggle) return;
  this._rotateTimer = setInterval(() => this.selectType(this.forecastType === 'daily' ? 'hourly' : 'daily'), seconds * 1000);
}

updated(changed) {
  if (!this.isConnected) return;
  this.attachResizeObserver();
  this.measureCard();
  this.updateClock();
  if (changed.has('config')) {
    this.syncClock();
    this.syncRotation();
    this.cancelAutoscroll();
    if (this.config?.autoscroll) this.autoscroll();
    this.subscribeForecastEvents();
  }
  if (changed.has('weather') && this.config?.forecast?.auto_rotate_seconds && !this._rotateTimer) this.syncRotation();
  const themeChanged = changed.has('_hass') && changed.get('_hass')?.themes !== this._hass?.themes;
  if (themeChanged || ['config', 'weather', 'forecasts', 'compareForecasts', 'forecastItems', 'language', '_compact', '_typeOverride', 'sun', '_zoom']
    .some(key => changed.has(key))) {
    this.drawChart();
  }
}

destroyChart() {
  this.forecastChart?.destroy();
  this.forecastChart = null;
}


measureCard() {
  const card = this.shadowRoot.querySelector('ha-card');
  if (!this.config) return;
  const fontSize = Math.max(1, Number(this.config.forecast.labels_font_size) || 11);
  const numberOfForecasts = Number(this.config.forecast.number_of_forecasts) || 0;

  if (!card) {
    return;
  }

  this.forecastItems = Math.max(1, numberOfForecasts > 0 ? Math.floor(numberOfForecasts) : Math.round(card.offsetWidth / (fontSize * 6)));
  const mode = this.config.mode;
  const compact = mode === 'compact' || (mode === 'auto' && card.offsetWidth > 0
    && card.offsetWidth < (Number(this.config.compact_width) || 400));
  if (compact !== this._compact) this._compact = compact;
}

ll(str) {
  const selectedLocale = this.config.locale || this.language || 'en';

  if (locale[selectedLocale] === undefined) {
    return locale.en[str] ?? str;
  }

  return locale[selectedLocale][str] ?? locale.en[str] ?? str;
}

/** Locale text with {placeholders} replaced. */
text(id, params = {}) {
  return this.ll(id).replace(/\{(\w+)\}/g, (_match, key) => params[key] ?? '');
}

  // Masonry layouts size the card with this value (units of 50 px). Use the real height when
  // the card is rendered, otherwise estimate it from the visible parts.
  getCardSize() {
    const measured = this.getBoundingClientRect?.().height || 0;
    if (measured > 0) return Math.max(3, Math.ceil(measured / 50));
    const config = this.config || {};
    const chart = Number(this.ef?.chart_height) || 180;
    let size = 1 + Math.ceil(chart / 50) + 2;
    if (config.show_main !== false) size += this.compact ? 2 : 2;
    if (config.show_attributes !== false) size += this.compact ? 1 : 2;
    return size;
  }

  // Sections layouts: the height follows the content, a fixed row count made the card overflow
  // and overlap the cards below it.
  getGridOptions() {
    return { columns: 12, min_columns: 4, rows: 'auto' };
  }

  getUnit(unit) {
    return this._hass?.config?.unit_system?.[unit] || '';
  }

  getWeatherIcon(condition, sun) {
    if (this.config.animated_icons === true) {
      const iconName = sun === 'below_horizon' ? weatherIconsNight[condition] : weatherIconsDay[condition];
      return animatedIcons[this.config.icon_style === 'style2' ? 'style2' : 'style1'][iconName || 'exceptional'];
    } else if (this.config.icons) {
      const iconName = sun === 'below_horizon' ? weatherIconsNight[condition] : weatherIconsDay[condition];
      return `${this.config.icons.replace(/\/?$/, '/')}${iconName || 'exceptional'}.svg`;
    }
    return weatherIcons[condition] || weatherIcons.exceptional;
  }

getWindDirIcon(bearing) {
  return windArrowIcon(bearing);
}

getWindDir(bearing) {
  const index = compassIndex(bearing);
  if (index === undefined) return typeof bearing === 'string' ? bearing : undefined;
  return this.ll('cardinalDirections')[index];
}

get entitySpeedUnit() {
  return this.weather?.attributes?.wind_speed_unit;
}

speed(value) {
  return convertSpeed(value, this.entitySpeedUnit, this.unitSpeed);
}

speedLabel() {
  return this.ll('units')[this.unitSpeed] || this.unitSpeed || '';
}

get temperatureUnit() {
  return this.weather?.attributes?.temperature_unit || this.getUnit('temperature');
}

/** Day/night for one forecast slot, from the sun entity (times of day) or the provider's is_daytime. */
isDay(item) {
  if (this.forecastType === 'daily') return true;
  const rising = Date.parse(this.sun?.attributes?.next_rising);
  const setting = Date.parse(this.sun?.attributes?.next_setting);
  if (!this.sun || !Number.isFinite(rising) || !Number.isFinite(setting)) return item.is_daytime !== false;
  const at = this.minutesOfDay(item.datetime);
  const from = this.minutesOfDay(rising);
  const to = this.minutesOfDay(setting);
  return from <= to ? at >= from && at <= to : at >= from || at <= to;
}

autoscroll() {
  if (!this.isConnected || !this.config.autoscroll || this.autoscrollTimeout) {
    return;
  }

  const updateChartOncePerHour = () => {
    const now = new Date();
    const nextHour = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        now.getHours()+1,
    );
    this.autoscrollTimeout = setTimeout(() => {
      this.autoscrollTimeout = null;
      this.drawChart();
      this.requestUpdate();
      this.autoscroll();
    }, nextHour - now);
  };

  updateChartOncePerHour();
}

cancelAutoscroll() {
  if (this.autoscrollTimeout) {
    clearTimeout(this.autoscrollTimeout);
  }
  this.autoscrollTimeout = null;
}

drawChart({ config, language, weather } = this) {
  if (!this.isConnected || !this.weatherAvailable || !this.visibleForecasts.length) {
    this.destroyChart();
    return;
  }

  const chartCanvas = this.renderRoot && this.renderRoot.querySelector('#forecastChart');
  if (!chartCanvas) {
    console.error('Canvas element not found:', this.renderRoot);
    return;
  }

  this.destroyChart();
  const f = this.ef;
  const hourly = this.forecastType === 'hourly';
  const tempUnit = this.temperatureUnit;
  const precipUnitFromEntity = weather.attributes.precipitation_unit;
  var lengthUnit = precipUnitFromEntity ? (precipUnitFromEntity === 'mm' ? 'km' : 'mi') : this.getUnit('length');
  const precipUnit = f.precipitation_type === 'probability'
    ? '%' : precipUnitFromEntity || (lengthUnit === 'km' ? this.ll('units')['mm'] : this.ll('units')['in']);
  const data = this.computeForecastData();
  const temperatureFormatter = new Intl.NumberFormat(language, {
    maximumFractionDigits: f.round_temp ? 0 : 1,
  });
  const formatTemperature = value => value == null ? '' : `${temperatureFormatter.format(value)}°`;

  const style = getComputedStyle(this);
  const body = getComputedStyle(document.body);
  const read = name => style.getPropertyValue(name).trim() || body.getPropertyValue(name).trim();
  const backgroundColor = read('--card-background-color');
  const textColor = read('--primary-text-color');
  const dividerColor = read('--divider-color');
  const canvas = this.renderRoot.querySelector('#forecastChart');
  if (!canvas) {
    requestAnimationFrame(() => this.drawChart());
    return;
  }

  const ctx = canvas.getContext('2d');
  const count = data.forecast.length;
  const dense = count > 12;
  // Many slots: precipitation labels shrink to numbers, temperature labels are thinned out to what fits.
  const compactLabels = f.compact_precipitation_labels === true || (dense && f.compact_precipitation_labels !== false);
  const labelSize = Math.max(1, Number(f.labels_font_size) || 11);
  const labelStep = chart => Math.max(1, Math.ceil(count / Math.max(1, Math.floor(chart.width / (labelSize * 5.2)))));
  const showTemperatureLabel = context => context.dataIndex % labelStep(context.chart) === 0;
  const interactive = f.interactive !== false;
  const accent = this.accent;
  const comfort = f.temperature_colors === 'comfort';
  const dashed = f.temperature_line === 'dashed' ? [6, 4] : [];
  const showWind = f.show_wind_in_chart === true;
  const todayAt = !hourly && f.highlight_today === true ? todayIndex(data.forecast, Date.now(), this.timeZone) : -1;
  const showProbabilityLine = f.show_probability_line === true && data.forecast.some(item => item.precipitation_probability != null);

  let precipMax;

  if (f.precipitation_type === 'probability') {
    precipMax = 100;
  } else {
    if (hourly) {
      precipMax = lengthUnit === 'km' ? 4 : 1;
    } else {
      precipMax = lengthUnit === 'km' ? 20 : 1;
    }
  }

  Chart.defaults.color = textColor;
  Chart.defaults.scale.grid.color = dividerColor;
  Chart.defaults.elements.line.fill = false;
  Chart.defaults.elements.line.tension = 0.3;
  Chart.defaults.elements.line.borderWidth = 1.5;
  Chart.defaults.elements.point.radius = 2;
  Chart.defaults.elements.point.hitRadius = 10;

  const temperatureDataset = (kind, label, values, color) => {
    const dataset = {
      mnKind: kind,
      label,
      type: 'line',
      data: values,
      yAxisID: 'TempAxis',
      borderColor: color,
      backgroundColor: color,
      borderDash: kind === 'low' && comfort && !dashed.length ? [4, 3] : dashed,
      ...(count > 24 ? { pointRadius: 0, pointHoverRadius: 4 } : {}),
    };
    if (comfort) {
      dataset.segment = { borderColor: segment => comfortColor((segment.p0.parsed.y + segment.p1.parsed.y) / 2, tempUnit) };
      dataset.pointBackgroundColor = point => comfortColor(point.parsed?.y, tempUnit);
      dataset.pointBorderColor = dataset.pointBackgroundColor;
    }
    return dataset;
  };
  const high = temperatureDataset('high', this.ll('tempHi'), data.tempHigh, f.temperature1_color);
  const low = temperatureDataset('low', this.ll('tempLo'), data.tempLow, f.temperature2_color);
  if (f.fill_temperature_range === true) {
    high.fill = '+1';
    high.backgroundColor = withAlpha(f.temperature1_color, 0.14);
    high.pointBackgroundColor = high.pointBackgroundColor || f.temperature1_color;
    high.pointBorderColor = high.pointBorderColor || f.temperature1_color;
  }

  const formatPrecip = rainfall => `${rainfall > 9 ? Math.round(rainfall) : rainfall.toFixed(1)}`;
  var datasets = [
    high,
    low,
    {
      mnKind: 'precip',
      label: this.ll('precip'),
      type: 'bar',
      data: data.precip,
      yAxisID: 'PrecipAxis',
      borderColor: f.precipitation_color,
      backgroundColor: f.precipitation_color,
      barPercentage: f.precip_bar_size / 100,
      categoryPercentage: 1.0,
      datalabels: {
        display: function (context) {
          const value = context.dataset.data[context.dataIndex];
          return value > 0 ? (compactLabels ? 'auto' : 'true') : false;
        },
        backgroundColor: compactLabels ? 'transparent' : backgroundColor,
        borderWidth: compactLabels ? 0 : 1.5,
        padding: compactLabels ? 1 : undefined,
        formatter: function (value, context) {
          const rainfall = context.dataset.data[context.dataIndex];
          const probability = data.forecast[context.dataIndex].precipitation_probability;
          const unit = compactLabels && f.precipitation_type === 'rainfall' ? '' : ` ${precipUnit}`;
          let formattedValue = `${formatPrecip(rainfall)}${unit}`;
          if (f.precipitation_type === 'rainfall' && probability != null && f.show_probability && !compactLabels) {
            formattedValue += `\n${Math.round(probability)}%`;
          }
          return formattedValue.replace('\n', '\n\n');
        },
        textAlign: 'center',
        textBaseline: 'middle',
        align: 'top',
        anchor: 'start',
        offset: compactLabels ? -12 : -10,
      },
    },
  ];

  if (showProbabilityLine) {
    datasets.push({
      mnKind: 'probability', label: this.ll('probability'), type: 'line', yAxisID: 'ProbAxis',
      data: data.forecast.map(item => item.precipitation_probability == null ? null : Number(item.precipitation_probability)),
      borderColor: withAlpha(f.precipitation_color, 0.9), backgroundColor: withAlpha(f.precipitation_color, 0.9),
      borderDash: [3, 3], pointRadius: 0, borderWidth: 1.5, datalabels: { display: false },
    });
  }
  if (showWind) {
    datasets.push({
      mnKind: 'wind', label: this.ll('wind'), type: 'line', yAxisID: 'WindAxis', data: data.windSpeed,
      borderColor: '#8d99ae', backgroundColor: '#8d99ae', pointRadius: 0, borderWidth: 1.2, datalabels: { display: false },
    }, {
      mnKind: 'gust', label: this.ll('gusts'), type: 'line', yAxisID: 'WindAxis', data: data.windGust,
      borderColor: '#8d99ae', backgroundColor: '#8d99ae', borderDash: [2, 3], pointRadius: 0, borderWidth: 1.2,
      datalabels: { display: false },
    });
  }

  const compareDataset = (kind, label, values) => ({
    mnKind: 'compare', label, type: 'line', yAxisID: 'TempAxis', data: values, borderColor: f.compare_color,
    backgroundColor: f.compare_color, borderDash: [5, 4], borderWidth: 1.5, pointRadius: 0, pointHoverRadius: 4,
    datalabels: { display: false },
  });
  if (data.compareHigh.some(value => value != null)) {
    datasets.push(compareDataset('high', `${this.compareName} ${this.ll('tempHi')}`, data.compareHigh));
    if (data.compareLow.some(value => value != null)) {
      datasets.push(compareDataset('low', `${this.compareName} ${this.ll('tempLo')}`, data.compareLow));
    }
  }
  const differenceFormatter = new Intl.NumberFormat(language, { maximumFractionDigits: 1, signDisplay: 'exceptZero' });
  const differenceLines = index => {
    const mine = data.tempHigh[index];
    const other = data.compareHigh[index];
    if (mine == null || other == null) return [];
    return [`${this.ll('difference')}: ${differenceFormatter.format(mine - other)}°`];
  };

  const chart_text_color = (f.chart_text_color === 'auto') ? textColor : f.chart_text_color;

  if (f.style === 'style2') {
    const labelDefaults = {
      display: showTemperatureLabel,
      formatter: (value, context) => formatTemperature(context.dataset.data[context.dataIndex]),
      anchor: 'center',
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      font: { size: parseInt(f.labels_font_size) + 1, lineHeight: 0.7 },
    };
    high.datalabels = { ...labelDefaults, align: 'top', color: chart_text_color || f.temperature1_color };
    low.datalabels = { ...labelDefaults, align: 'bottom', color: chart_text_color || f.temperature2_color };
  }

  const hasAxis = id => datasets.some(dataset => dataset.yAxisID === id);
  const tooltipLabel = context => {
    const kind = context.dataset.mnKind;
    const value = context.formattedValue;
    const item = data.forecast[context.dataIndex] || {};
    const probability = item.precipitation_probability;
    if (kind === 'precip') {
      if (f.precipitation_type === 'rainfall' && f.show_probability && probability != null) {
        return `${context.dataset.label}: ${value} ${precipUnit} / ${Math.round(probability)}%`;
      }
      return `${context.dataset.label}: ${value} ${precipUnit}`;
    }
    if (kind === 'probability') return `${context.dataset.label}: ${value} %`;
    if (kind === 'wind' || kind === 'gust') return `${context.dataset.label}: ${value} ${this.speedLabel()}`;
    return `${context.dataset.label}: ${value} ${tempUnit}`;
  };

  this.forecastChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.dateTime,
      datasets: datasets,
    },
    options: {
      maintainAspectRatio: false,
      animation: f.disable_animation === true ? { duration: 0 } : {},
      events: ['mousemove', 'mouseout', 'click', 'touchstart', 'touchmove'],
      interaction: interactive ? { mode: 'index', intersect: false } : { mode: 'nearest', intersect: true },
      layout: {
        padding: {
          bottom: compactLabels ? 12 : 10,
        },
      },
      scales: {
        x: {
          position: 'top',
          border: {
            width: 0,
          },
          grid: {
            drawTicks: false,
            color: dividerColor,
          },
          ticks: {
              maxRotation: 0,
              autoSkip: true,
              color: f.chart_datetime_color || textColor,
              ...(todayAt >= 0 ? { font: tick => ({ weight: tick.index === todayAt ? 'bold' : 'normal' }) } : {}),
              padding: f.precipitation_type === 'rainfall' && f.show_probability && !hourly ? 4 : 10,
              callback: (value) => {
                  const datetime = this.forecastChart?.data.labels?.[value] ?? data.dateTime[value];
                  if (datetime === undefined) return '';
                  const dateObj = new Date(datetime);
                  let time = this.formatTime(dateObj, config.use_12hour_format ? { minute: undefined } : {});

                  if (hourly && this.minutesOfDay(dateObj) === 0) {
                      const date = dateObj.toLocaleDateString(language, { day: 'numeric', month: 'short', timeZone: this.timeZone });
                      time = time.replace('a.m.', 'AM').replace('p.m.', 'PM');
                      return [date, time];
                  }

                  if (!hourly) {
                      return dateObj.toLocaleString(language, { weekday: 'short', timeZone: this.timeZone }).toUpperCase();
                  }

                  return time.replace('a.m.', 'AM').replace('p.m.', 'PM');
              },
          },
          reverse: document.dir === 'rtl' ? true : false,
        },
        TempAxis: {
          position: 'left',
          beginAtZero: false,
          suggestedMin: data.temperatureBounds.min,
          suggestedMax: data.temperatureBounds.max,
          grid: {
            display: false,
            drawTicks: false,
          },
          ticks: {
            display: false,
          },
        },
        PrecipAxis: {
          position: 'right',
          suggestedMax: precipMax,
          grid: {
            display: false,
            drawTicks: false,
          },
          ticks: {
            display: false,
          },
        },
        ...(hasAxis('ProbAxis') ? { ProbAxis: { position: 'right', min: 0, max: 100, display: false, grid: { display: false } } } : {}),
        ...(hasAxis('WindAxis') ? { WindAxis: { position: 'right', beginAtZero: true, display: false, grid: { display: false } } } : {}),
      },
      plugins: {
        legend: {
          display: false,
        },
        mnCrosshair: { enabled: interactive, color: withAlpha(accent, 0.85) },
        mnNow: {
          enabled: hourly && f.show_now_marker !== false,
          times: data.dateTime.map(value => Date.parse(value)),
          now: Date.now(),
          color: accent,
          label: this.ll('now'),
          fontSize: Math.max(9, parseInt(f.labels_font_size) - 1),
        },
        mnToday: { enabled: todayAt >= 0, index: todayAt, count, color: f.highlight_today_color || 'rgba(127, 127, 127, 0.12)' },
        mnNight: { night: hourly && f.night_shading === true ? data.night : [], color: withAlpha('#3c466e', 0.16) },
        datalabels: {
          display: showTemperatureLabel,
          backgroundColor: backgroundColor,
          borderColor: context => context.dataset.pointBackgroundColor && typeof context.dataset.pointBackgroundColor === 'string'
            ? context.dataset.pointBackgroundColor : (context.dataset.borderColor || context.dataset.backgroundColor),
          borderRadius: 0,
          borderWidth: 1.5,
          padding: f.precipitation_type === 'rainfall' && f.show_probability && !hourly ? 3 : 4,
          color: chart_text_color || textColor,
          font: {
            size: f.labels_font_size,
            lineHeight: 0.7,
          },
          formatter: function (value, context) {
            return formatTemperature(context.dataset.data[context.dataIndex]);
          },
        },
        tooltip: {
          caretSize: 0,
          caretPadding: 15,
          filter: item => item.raw != null,
          callbacks: {
            title: (items) => new Date(items[0].label).toLocaleDateString(language, {
              month: 'short',
              day: 'numeric',
              weekday: 'short',
              hour: hourly ? 'numeric' : undefined,
              minute: hourly ? 'numeric' : undefined,
              hour12: config.use_12hour_format,
              timeZone: this.timeZone,
            }),
            label: tooltipLabel,
            afterBody: (items) => [...this.tooltipDetails(data.forecast[items[0].dataIndex], { skipWind: showWind }), ...differenceLines(items[0].dataIndex)],
          },
        },
      },
    },
  });
}

/** Extra tooltip lines: condition, humidity, wind with direction and gusts. */
tooltipDetails(item, { skipWind = false } = {}) {
  if (!item) return [];
  const lines = [];
  if (item.condition && this.ll(item.condition) !== item.condition) lines.push(this.ll(item.condition));
  if (item.humidity != null && Number.isFinite(Number(item.humidity))) lines.push(`${this.ll('humidity')}: ${Math.round(Number(item.humidity))} %`);
  const speed = this.speed(item.wind_speed);
  if (!skipWind && speed !== undefined) {
    const direction = this.getWindDir(item.wind_bearing);
    lines.push(`${this.ll('wind')}: ${speed} ${this.speedLabel()}${direction ? ` ${direction}` : ''}`);
    const gust = this.speed(item.wind_gust_speed);
    if (gust !== undefined) lines.push(`${this.ll('gusts')}: ${gust} ${this.speedLabel()}`);
  }
  return lines;
}

/** Forecast entries after the period options (hours, days, number), before zooming. */
get baseForecasts() {
  const type = this.forecastType;
  const f = this.config.forecast;
  const cutoff = (type === 'hourly' ? 1 : 24) * 3600000;
  const now = Date.now();
  let items = (this.forecasts || []).filter(item => !this.config.autoscroll ||
    now - Date.parse(item.datetime) <= cutoff);
  const hours = Number(f.hours) || 0;
  const days = Number(f.days) || 0;
  if (type === 'hourly' && hours > 0) {
    return items.filter(item => Date.parse(item.datetime) >= now - 3600000
      && Date.parse(item.datetime) <= now + hours * 3600000);
  }
  if (type === 'daily' && days > 0) return items.slice(0, days);
  return items.slice(0, this.forecastItems);
}

/** Entries shown now: the period options, narrowed by the zoom buttons. */
get visibleForecasts() {
  const all = this.baseForecasts;
  const { start, count } = this._zoom;
  if (!count || count >= all.length) return all;
  const from = Math.max(0, Math.min(start, all.length - count));
  return all.slice(from, from + count);
}

get zoomed() {
  return this._zoom.count > 0 && this._zoom.count < this.baseForecasts.length;
}

/** Zoom in (factor < 1) or out (factor > 1) around the centre of the visible part. */
zoomBy(factor) {
  const total = this.baseForecasts.length;
  const current = this._zoom.count && this._zoom.count < total ? this._zoom.count : total;
  const next = Math.max(3, Math.min(total, Math.round(current * factor)));
  const start = (this._zoom.count ? this._zoom.start : 0) + Math.floor((current - next) / 2);
  this._zoom = next >= total ? { start: 0, count: 0 } : { start: Math.max(0, Math.min(start, total - next)), count: next };
}

panBy(direction) {
  const total = this.baseForecasts.length;
  const count = this._zoom.count;
  if (!count || count >= total) return;
  const step = Math.max(1, Math.floor(count / 2));
  this._zoom = { start: Math.max(0, Math.min(this._zoom.start + direction * step, total - count)), count };
}

resetZoom() {
  this._zoom = { start: 0, count: 0 };
}

computeForecastData({ config } = this) {
  const forecast = this.visibleForecasts;
  const f = this.ef;
  const number = value => value == null || value === '' || !Number.isFinite(Number(value)) ? null : Number(value);
  const temperature = value => {
    const n = number(value);
    return n == null ? null : f.round_temp ? Math.round(n) : n;
  };
  const tempHigh = forecast.map(item => temperature(item.temperature));
  const tempLow = forecast.map(item => temperature(item.templow));
  const matched = this.compareEntity && this.compareForecasts?.length
    ? alignForecast(forecast, this.compareForecasts, this.forecastType === 'hourly', this.timeZone) : [];
  const compareHigh = matched.map(item => item ? temperature(item.temperature) : null);
  const compareLow = matched.map(item => item ? temperature(item.templow) : null);
  const temperatures = [...tempHigh, ...tempLow, ...compareHigh, ...compareLow].filter(value => value != null);
  return {
    forecast,
    dateTime: forecast.map(item => item.datetime),
    tempHigh,
    tempLow,
    compareHigh,
    compareLow,
    precip: forecast.map(item => number(f.precipitation_type === 'probability'
      ? item.precipitation_probability : item.precipitation)),
    windSpeed: forecast.map(item => this.speed(item.wind_speed) ?? null),
    windGust: forecast.map(item => this.speed(item.wind_gust_speed) ?? null),
    night: forecast.map(item => !this.isDay(item)),
    temperatureBounds: {
      min: temperatures.length ? Math.min(...temperatures) - 5 : undefined,
      max: temperatures.length ? Math.max(...temperatures) + 3 : undefined
    }
  };
}

  render({config, _hass, weather} = this) {
    if (!config || !_hass) {
      return html``;
    }
    if (!this.weatherAvailable) {
      return html`
        <ha-card header=${ifDefined(config.title)}>
          <div class="card">
            Weather entity ${config.entity} is unavailable.
          </div>
        </ha-card>
      `;
    }
    const f = this.ef;
    const expandIcon = expandedTriggers(config).includes('icon');
    const style = [
      `--mn-icon-size:${config.icons_size}px`,
      `--mn-temp-size:${config.current_temp_size}px`,
      `--mn-time-size:${config.time_size}px`,
      `--mn-day-size:${config.day_date_size}px`,
      `--mn-chart-height:${f.chart_height}px`,
      `--mn-accent:${this.accent}`,
      `--mn-label-size:${Number(f.labels_font_size) || 11}px`,
    ].join(';');
    return html`
      <ha-card header=${ifDefined(config.title)} class=${[this.compact ? 'compact' : '', expandIcon ? 'has-expand' : '', config.header_layout === 'classic' ? 'classic' : ''].join(' ').trim()}
        @dblclick=${this.onDoubleClick}>
        ${expandIcon ? html`
          <button type="button" class="expand-button" aria-label=${this.ll('expandLabel')} title=${this.ll('expandLabel')}
            @click=${() => this.openExpanded()}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8"
              stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M11 2h5v5M7 16H2v-5M16 2l-5.5 5.5M2 16l5.5-5.5"/></svg>
          </button>` : nothing}
        <div class="card" style=${style}>
          ${this.renderWarnings()}
          ${this.renderMain()}
          ${this.renderExtraValues()}
          ${this.renderHintsRow()}
          ${this.renderAttributes()}
          ${this.renderMoon()}
          ${this.renderAir()}
          ${this.renderMeasured()}
          ${this.forecastError || !this.visibleForecasts.length ? html`
            <div class="forecast-status" role="status">${this.forecastError || 'No forecast data available.'}</div>
          ` : ''}
          ${this.renderZoom()}
          <div class="chart-container" ?hidden=${!this.visibleForecasts.length}>
            <canvas id="forecastChart"></canvas>
          </div>
          ${this.renderLimitNotice()}
          ${this.renderCompare()}
          ${this.renderForecastConditionIcons()}
          ${this.renderWind()}
          ${this.renderExtraRows()}
          ${this.renderTable()}
          ${this.renderLastUpdated()}
        </div>
      </ha-card>
    `;
  }

/** Double click on free areas (not on the main section or the icon rows, which have their own actions). */
onDoubleClick = event => {
  if (!expandedTriggers(this.config).includes('double_tap')) return;
  const own = event.composedPath().some(node => node.classList
    && (node.classList.contains('main') || node.classList.contains('conditions') || node.classList.contains('expand-button')));
  if (!own) this.openExpanded();
};

/** Text when the source delivers fewer days or hours than the options ask for, otherwise null. */
get limitNotice() {
  const f = this.config.forecast;
  const items = this.forecasts || [];
  if (!items.length || this.forecastError) return null;
  const hourly = this.forecastType === 'hourly';
  const asked = Math.max(Number(f.number_of_forecasts) || 0, Number(hourly ? f.hours : f.days) || 0);
  const delivered = hourly ? items.filter(item => Date.parse(item.datetime) >= Date.now() - 3600000).length : items.length;
  return asked > delivered ? this.text(hourly ? 'limitHours' : 'limitDays', { count: delivered }) : null;
}

renderLimitNotice() {
  const notice = this.limitNotice;
  return notice ? html`<div class="forecast-note" role="note">${notice}</div>` : nothing;
}

renderZoom() {
  if (this.config.forecast.zoom !== true || this.baseForecasts.length < 4) return nothing;
  const total = this.baseForecasts.length;
  const { start, count } = this._zoom;
  const zoomed = this.zoomed;
  const button = (label, icon, action, disabled) => html`
    <button type="button" class="zoom-button" aria-label=${this.ll(label)} title=${this.ll(label)}
      ?disabled=${disabled} @click=${action}><ha-icon icon=${icon}></ha-icon></button>`;
  return html`<div class="zoom-bar" role="group" aria-label=${this.ll('zoomIn')}>
    ${button('panBack', 'mdi:chevron-left', () => this.panBy(-1), !zoomed || start <= 0)}
    ${button('zoomOut', 'mdi:magnify-minus-outline', () => this.zoomBy(2), !zoomed)}
    ${button('zoomIn', 'mdi:magnify-plus-outline', () => this.zoomBy(0.5), (zoomed ? count : total) <= 3)}
    ${button('panForward', 'mdi:chevron-right', () => this.panBy(1), !zoomed || start + count >= total)}
    ${button('zoomReset', 'mdi:fit-to-screen-outline', () => this.resetZoom(), !zoomed)}
  </div>`;
}

renderTable() {
  const f = this.ef;
  const items = this.visibleForecasts;
  if (f.show_table !== true || !items.length) return nothing;
  const hourly = this.forecastType === 'hourly';
  const has = key => items.some(item => item[key] != null && item[key] !== '');
  const number = (value, digits = 1) => {
    if (value == null || value === '' || !Number.isFinite(Number(value))) return '—';
    const factor = 10 ** digits;
    return String(Math.round(Number(value) * factor) / factor);
  };
  const temperature = value => number(value, f.round_temp ? 0 : 1);
  const when = item => {
    const date = new Date(item.datetime);
    const day = date.toLocaleDateString(this.language, { weekday: 'short', timeZone: this.timeZone });
    return hourly ? `${day} ${this.formatTime(date)}`
      : `${day} ${date.toLocaleDateString(this.language, { day: 'numeric', month: 'short', timeZone: this.timeZone })}`;
  };
  const columns = {
    condition: has('condition'), precipitation: has('precipitation'), probability: has('precipitation_probability'),
    wind: has('wind_speed'), humidity: has('humidity'),
  };
  const precipUnit = this.weather.attributes.precipitation_unit || '';
  return html`
    <div class="forecast-table" tabindex="0" role="region" aria-label=${this.ll('forecast')}>
      <table>
        <thead><tr>
          <th></th>
          ${columns.condition ? html`<th></th>` : ''}
          <th>${this.ll('tempHi')}</th>
          ${columns.precipitation ? html`<th>${this.ll('precip')}${precipUnit ? html` <span class="unit">${precipUnit}</span>` : ''}</th>` : ''}
          ${columns.probability ? html`<th>${this.ll('probability')}</th>` : ''}
          ${columns.wind ? html`<th>${this.ll('wind')} <span class="unit">${this.speedLabel()}</span></th>` : ''}
          ${columns.humidity ? html`<th>${this.ll('humidity')}</th>` : ''}
        </tr></thead>
        <tbody>${items.map(item => html`<tr>
          <th scope="row">${when(item)}</th>
          ${columns.condition ? html`<td class="condition">${item.condition ? (this.ll(item.condition) !== item.condition ? this.ll(item.condition) : item.condition) : '—'}</td>` : ''}
          <td>${temperature(item.temperature)}°${has('templow') ? html` / ${temperature(item.templow)}°` : ''}</td>
          ${columns.precipitation ? html`<td>${number(item.precipitation)}</td>` : ''}
          ${columns.probability ? html`<td>${number(item.precipitation_probability, 0)} %</td>` : ''}
          ${columns.wind ? html`<td>${(() => { const speed = this.speed(item.wind_speed); const dir = this.getWindDir(item.wind_bearing); return html`${Number.isFinite(speed) ? speed : '—'}${dir ? html` ${dir}` : ''}`; })()}</td>` : ''}
          ${columns.humidity ? html`<td>${number(item.humidity, 0)} %</td>` : ''}
        </tr>`)}</tbody>
      </table>
    </div>`;
}

/** Extra per-day rows under the forecast (daily view): values from a list attribute of any entity. */
renderExtraRows() {
  const rows = this.config.forecast.extra_rows;
  const items = this.visibleForecasts;
  if (!Array.isArray(rows) || !rows.length || this.forecastType !== 'daily' || !items.length) return nothing;
  const formatter = (value, decimals) => new Intl.NumberFormat(this.language,
    decimals === undefined ? { maximumFractionDigits: 1 } : { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value);
  return html`${rows.map(row => {
    const values = extraRowValues(row, this._hass.states, items, this.timeZone, formatter);
    return html`
      <div class="extra-row" style=${`grid-template-columns:repeat(${items.length}, minmax(0, 1fr))`}
        title=${ifDefined(row.name)}>
        ${values.map(text => html`<div class="extra-cell">${row.icon ? html`<ha-icon icon=${row.icon}
          style=${ifDefined(row.icon_color ? `color:${row.icon_color}` : undefined)}></ha-icon>` : nothing}${text === null
          ? html`<span class="extra-empty"></span>` : html`<span>${text}${row.unit ? html`<span class="extra-unit"> ${row.unit}</span>` : ''}</span>`}</div>`)}
      </div>`;
  })}`;
}

/** Additional values in the header: entities (or one attribute of them) shown as small items. */
renderExtraValues() {
  if (this.config.show_main === false) return nothing;
  const formatter = (value, decimals) => new Intl.NumberFormat(this.language,
    decimals === undefined ? { maximumFractionDigits: 2 } : { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value);
  const values = headerValues(this.config.extra_values, this._hass.states, formatter);
  if (!values.length) return nothing;
  return html`<div class="extra-values">${values.map(value => html`
    <button type="button" class="extra-value" title=${value.name} @click=${() => this._fire('hass-more-info', { entityId: value.entity })}>
      ${value.icon ? html`<ha-icon icon=${value.icon}></ha-icon>` : nothing}<span>${value.text}</span>
    </button>`)}</div>`;
}

renderMeasured() {
  const id = this.config.measured_temperature;
  if (!id) return nothing;
  const state = this._hass?.states?.[id];
  const hourly = this.hourlyForecasts?.length ? this.hourlyForecasts : (this.forecastType === 'hourly' ? this.forecasts : []);
  const deviation = measuredDeviation({
    state: state?.state, unit: state?.attributes?.unit_of_measurement, entityUnit: this.temperatureUnit, items: hourly, now: Date.now(),
  });
  if (!deviation) return nothing;
  const sign = new Intl.NumberFormat(this.language, { maximumFractionDigits: 1, signDisplay: 'exceptZero' });
  return html`
    <div class="air">
      <button type="button" class="air-chip measured-chip" @click=${() => this._fire('hass-more-info', { entityId: id })}>
        <ha-icon icon="mdi:thermometer-check"></ha-icon>
        <span>${this.ll('measured')} <b>${deviation.measured}°</b></span>
        <span class="air-level">${this.ll('forecast')} ${deviation.forecast}°</span>
        <b>${sign.format(deviation.delta)}°</b>
      </button>
    </div>`;
}

get compareName() {
  const id = this.compareEntity;
  return this._hass?.states?.[id]?.attributes?.friendly_name || id || '';
}

renderCompare() {
  if (!this.compareEntity) return nothing;
  if (!this.compareSupports(this.forecastType)) {
    return html`<div class="forecast-status" role="status">${this.ll('compareUnavailable')}</div>`;
  }
  if (!this.compareForecasts?.length) return nothing;
  return html`<div class="compare-legend">
    <span class="compare-line" style="border-color:${this.config.forecast.compare_color}"></span>${this.compareName}</div>`;
}

renderAir() {
  const air = this._air;
  if (!air) return nothing;
  const details = this.config.show_air_quality_details === true && !this.compact;
  const level = air.value === undefined ? null : aqiLevel(air.value, air.scale);
  const more = id => id && this._fire('hass-more-info', { entityId: id });
  const item = entry => html`<span class="air-item" title=${entry.label}>
    <span class="air-name">${entry.label}</span> ${entry.value === undefined ? '—' : html`${Math.round(entry.value * 10) / 10}${entry.unit ? html` <span class="air-unit">${entry.unit}</span>` : ''}`}
  </span>`;
  return html`
    <div class="air">
      ${air.entity ? html`
        <button type="button" class="air-chip" aria-label=${this.ll('airQuality')} @click=${() => more(air.entity)}>
          <span class="air-dot" style=${level ? `background:${level.color}` : ''}></span>
          <span>${this.ll('airQuality')}</span>
          <b>${level ? air.value : '—'}</b>
          ${level ? html`<span class="air-level">${this.ll(level.key)}</span>` : ''}
        </button>` : ''}
      ${details ? html`${air.details.map(item)}${air.pollen.length ? html`<span class="air-group">${this.ll('pollen')}</span>${air.pollen.map(item)}` : ''}` : ''}
    </div>`;
}

renderMoon() {
  if (this.config.show_moon !== true || this.compact) return nothing;
  const config = this.config;
  const now = new Date();
  const computed = moonPhase(now);
  const fromSensor = phaseFromSensor(this.moonSensor);
  const phase = fromSensor ?? computed.phase;
  const dayMonth = date => date.toLocaleDateString(this.language, { weekday: 'short', day: 'numeric', month: 'short', timeZone: this.timeZone });
  const events = config.show_moon_events === true && !this.compact ? nextMoonEvents(now) : null;
  return html`
    <div class="moon-row">
      <div class="moon" title=${this.ll(MOON_PHASE_KEYS[phase])}>
        <ha-icon icon=${MOON_ICONS[phase]}></ha-icon> ${this.ll(MOON_PHASE_KEYS[phase])}${fromSensor === undefined ? html` · ${computed.illumination} %` : ''}
      </div>
      ${events ? html`
        <div class="moon-event" title=${this.ll('moonFull')}><ha-icon icon="mdi:moon-full"></ha-icon> ${dayMonth(events.full)}</div>
        <div class="moon-event" title=${this.ll('moonNew')}><ha-icon icon="mdi:moon-new"></ha-icon> ${dayMonth(events.new)}</div>` : ''}
    </div>`;
}

renderWarnings() {
  if (!this.config.warning_entities?.length || !this._warnings.length) return nothing;
  const limit = this.compact ? 1 : Math.max(1, Number(this.config.warnings_max) || 3);
  const shown = this._warnings.slice(0, limit);
  const more = this._warnings.length - shown.length;
  return html`
    <div class="warnings" role="note" aria-label=${this.ll('warningsTitle')}>
      ${shown.map(warning => html`
        <div class="warning level-${warning.level}" title=${warning.description || ''}
          @click=${() => this._fire('hass-more-info', { entityId: warning.entity })}>
          <ha-icon icon="mdi:alert"></ha-icon>
          <span class="warning-title">${warning.title}</span>
          <span class="warning-meta">${this.ll(`warningLevel${warning.level}`)}${Number.isFinite(Date.parse(warning.end))
            ? html` · ${this.text('warningUntil', { time: this.formatWarningTime(warning.end) })}` : ''}</span>
        </div>`)}
      ${more > 0 ? html`<div class="warning-more">${this.text('warningsMore', { count: more })}</div>` : ''}
    </div>`;
}

formatWarningTime(value) {
  const date = new Date(value);
  const sameDay = new Date().toDateString() === date.toDateString();
  return sameDay ? this.formatTime(date)
    : `${date.toLocaleDateString(this.language, { weekday: 'short', timeZone: this.timeZone })} ${this.formatTime(date)}`;
}

get hints() {
  if (!this.config.show_hints) return [];
  const hourly = this.hourlyForecasts?.length ? this.hourlyForecasts
    : (this.forecastType === 'hourly' ? this.forecasts : []);
  const hints = computeHints({
    hourly, speedUnit: this.entitySpeedUnit || 'km/h', sun: this.sun, options: this.config.hint_options || {},
  });
  const icons = {
    hintRainStarts: 'mdi:weather-rainy', hintRainEnds: 'mdi:weather-partly-rainy', hintSnowStarts: 'mdi:weather-snowy',
    hintSnowEnds: 'mdi:weather-snowy', hintTempDrop: 'mdi:thermometer-chevron-down', hintTempRise: 'mdi:thermometer-chevron-up',
    hintGusts: 'mdi:weather-windy', hintSunset: 'mdi:weather-sunset-down', hintSunrise: 'mdi:weather-sunset-up',
  };
  return hints.map(hint => ({
    icon: icons[hint.id],
    text: this.text(hint.id, {
      time: hint.params.time ? this.formatWarningTime(hint.params.time) : '',
      delta: hint.params.delta != null ? `${hint.params.delta} ${this.temperatureUnit}` : '',
      hours: hint.params.hours,
      speed: hint.params.kmh != null ? convertSpeed(hint.params.kmh, 'km/h', this.unitSpeed) : '',
      unit: this.speedLabel(),
    }),
  }));
}

renderHints() {
  const hints = this.hints.slice(0, this.compact ? 2 : 4);
  if (!hints.length) return nothing;
  return html`<ul class="hints">${hints.map(hint => html`<li><ha-icon icon=${hint.icon}></ha-icon>${hint.text}</li>`)}</ul>`;
}

renderHintsRow() {
  const toolbar = this.renderToolbar();
  const hints = this.renderHints();
  if (toolbar === nothing && hints === nothing) return nothing;
  return html`<div class="hints-row">${toolbar}${hints}</div>`;
}

renderToolbar() {
  if (this.config.forecast.show_toggle !== true || !this.canToggle) return nothing;
  return html`
    <div class="toolbar" role="group" aria-label=${this.ll('toggleLabel')}>
      ${['daily', 'hourly'].map(type => html`
        <button type="button" class="chip" aria-pressed=${this.forecastType === type}
          @click=${() => this.selectType(type, true)}>
          <ha-icon icon=${type === 'daily' ? 'mdi:calendar-today' : 'mdi:clock-outline'}></ha-icon>${this.ll(type)}</button>`)}
    </div>`;
}

renderMain({ config, sun, weather, temperature, feels_like, description } = this) {
  if (config.show_main === false)
    return html``;

  const showTime = config.show_time;
  const showDay = config.show_day;
  const showDate = config.show_date;
  const showFeelsLike = config.show_feels_like;
  const showDescription = config.show_description;
  const showCurrentCondition = config.show_current_condition !== false;
  const showTemperature = config.show_temperature !== false;

  let roundedTemperature = parseFloat(temperature);
  if (!isNaN(roundedTemperature) && roundedTemperature % 1 !== 0) {
    roundedTemperature = Math.round(roundedTemperature * 10) / 10;
  }

  let roundedFeelsLike = parseFloat(feels_like);
  if (!isNaN(roundedFeelsLike) && roundedFeelsLike % 1 !== 0) {
    roundedFeelsLike = Math.round(roundedFeelsLike * 10) / 10;
  }

  const iconHtml = config.animated_icons || config.icons
    ? html`<img src="${this.getWeatherIcon(weather.state, sun?.state)}" alt="">`
    : html`<ha-icon icon="${this.getWeatherIcon(weather.state, sun?.state)}"></ha-icon>`;

  const a = this._mainActions;
  return html`
    <div class="main" tabindex="0" role="button"
      @click=${a.click} @pointerdown=${a.pointerdown} @pointerup=${a.pointerup} @pointercancel=${a.pointercancel}
      @pointerleave=${a.pointerleave} @contextmenu=${a.contextmenu}
      @keydown=${event => { if (event.key === 'Enter') a.click(); }}>
      ${iconHtml}
      <div>
        <div>
          ${showTemperature ? html`${Number.isFinite(roundedTemperature) ? roundedTemperature : '—'}<span>${this.temperatureUnit}</span>` : ''}
          ${showFeelsLike ? html`
            <div class="feels-like">
              ${this.ll('feelsLike')}
              ${Number.isFinite(roundedFeelsLike) ? html`${roundedFeelsLike}${this.temperatureUnit}` : '—'}
            </div>
          ` : ''}
          ${showCurrentCondition ? html`
            <div class="current-condition">
              <span>${this.ll(weather.state)}</span>
            </div>
          ` : ''}
          ${showDescription ? html`
            <div class="description">
              ${description ?? '—'}
            </div>
          ` : ''}
        </div>
        ${showTime ? html`
          <div class="current-time">
            <div id="digital-clock"></div>
            ${showDay ? html`<div class="date-text day"></div>` : ''}
            ${showDay && showDate ? html` ` : ''}
            ${showDate ? html`<div class="date-text date"></div>` : ''}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

renderAttributes({ config, humidity, pressure, windSpeed, windDirection, sun, uv_index, dew_point, wind_gust_speed, visibility } = this) {
  if (config.show_attributes == false)
    return html``;

  const compact = this.compact;
  const dWindSpeed = this.speed(windSpeed);
  const dPressure = convertPressure(pressure, this.weather.attributes.pressure_unit, this.unitPressure);
  const dGust = this.speed(wind_gust_speed);

  const showHumidity = config.show_humidity !== false;
  const showPressure = config.show_pressure !== false && !compact;
  const showWindDirection = config.show_wind_direction !== false && !compact;
  const showWindSpeed = config.show_wind_speed !== false;
  const showSun = config.show_sun !== false;
  const showDewpoint = config.show_dew_point == true && !compact;
  const showWindgustspeed = config.show_wind_gust_speed == true && !compact;
  const showVisibility = config.show_visibility == true && !compact;
  const elevation = Number(sun?.attributes?.elevation);

return html`
    <div class="attributes">
      ${((showHumidity && humidity !== undefined) || (showPressure && dPressure !== undefined) || showDewpoint || showVisibility) ? html`
        <div>
          ${showHumidity && humidity !== undefined ? html`
            <ha-icon icon="hass:water-percent"></ha-icon> ${humidity} %<br>
          ` : ''}
          ${showPressure && dPressure !== undefined ? html`
            <ha-icon icon="hass:gauge"></ha-icon> ${dPressure} ${this.ll('units')[this.unitPressure]} <br>
          ` : ''}
          ${showDewpoint ? html`
            <ha-icon icon="hass:thermometer-water"></ha-icon> ${dew_point !== undefined ? html`${dew_point} ${this.temperatureUnit}` : '—'} <br>
          ` : ''}
          ${showVisibility ? html`
            <ha-icon icon="hass:eye"></ha-icon> ${visibility !== undefined ? html`${visibility} ${this.weather.attributes.visibility_unit}` : '—'}
          ` : ''}
        </div>
      ` : ''}
      ${((showSun && sun !== undefined) || (!compact && typeof uv_index !== 'undefined' && uv_index !== undefined && config.show_uv !== false)) ? html`
        <div>
          ${!compact && typeof uv_index !== 'undefined' && uv_index !== undefined && config.show_uv !== false ? html`
            <div>
              <ha-icon icon="hass:white-balance-sunny"></ha-icon> UV: ${Math.round(uv_index * 10) / 10}
            </div>
          ` : ''}
          ${showSun && sun !== undefined ? html`
            <div>
              ${this.renderSun()}
            </div>
          ` : ''}
          ${config.show_sun_elevation && Number.isFinite(elevation) ? html`
            <div title=${this.ll('sunElevation')}>
              <ha-icon icon="mdi:angle-acute"></ha-icon> ${Math.round(elevation)}°
            </div>
          ` : ''}
        </div>
      ` : ''}
      ${((showWindDirection && windDirection !== undefined) || (showWindSpeed && dWindSpeed !== undefined) || showWindgustspeed) ? html`
        <div>
          ${showWindDirection && windDirection !== undefined ? html`
            <ha-icon icon="hass:${this.getWindDirIcon(windDirection) ?? 'help'}"></ha-icon> ${this.getWindDir(windDirection) ?? '—'} <br>
          ` : ''}
          ${showWindSpeed && dWindSpeed !== undefined ? html`
            <ha-icon icon="hass:weather-windy"></ha-icon>
            ${Number.isFinite(dWindSpeed) ? dWindSpeed : '—'} ${this.speedLabel()} <br>
          ` : ''}
          ${showWindgustspeed ? html`
            <ha-icon icon="hass:weather-windy-variant"></ha-icon>
            ${dGust !== undefined ? html`${dGust} ${this.speedLabel()}` : '—'}
          ` : ''}
        </div>
      ` : ''}
    </div>
`;
}

renderSun({ sun } = this) {
  if (!sun?.attributes?.next_rising || !sun.attributes.next_setting) {
    return html``;
  }

  return html`
    <ha-icon icon="mdi:weather-sunset-up"></ha-icon>
      ${this.formatTime(sun.attributes.next_rising, this.sunZone ? { timeZone: this.sunZone } : {})}<br>
    <ha-icon icon="mdi:weather-sunset-down"></ha-icon>
      ${this.formatTime(sun.attributes.next_setting, this.sunZone ? { timeZone: this.sunZone } : {})}
  `;
}

get denseForecast() {
  return this.visibleForecasts.length > DENSE_FORECAST;
}

renderForecastConditionIcons({ config } = this) {
  const forecast = this.visibleForecasts;

  if (config.forecast.condition_icons === false || this.denseForecast) {
    return html``;
  }

  const a = this._rowActions;
  return html`
    <div class="conditions" @click=${a.click} @pointerdown=${a.pointerdown} @pointerup=${a.pointerup}
      @pointercancel=${a.pointercancel} @pointerleave=${a.pointerleave} @contextmenu=${a.contextmenu}>
      ${forecast.map((item) => {
        const isDayTime = this.isDay(item);
        const condition = item.condition;
        const state = isDayTime ? 'above_horizon' : 'below_horizon';
        const iconHtml = config.animated_icons || config.icons
          ? html`<img class="icon" src="${this.getWeatherIcon(condition, state)}" alt="">`
          : html`<ha-icon icon="${this.getWeatherIcon(condition, state)}"></ha-icon>`;

        return html`
          <div class="forecast-item">
            ${iconHtml}
          </div>
        `;
      })}
    </div>
  `;
}

renderWind() {
  const f = this.ef;
  if (f.show_wind_forecast === false || this.denseForecast) {
    return html``;
  }
  const forecast = this.visibleForecasts;
  const unit = this.speedLabel();
  // Some services deliver no wind at all: no row of dashes then.
  if (!forecast.some(item => Number.isFinite(this.speed(item.wind_speed)))) return html``;

  return html`
    <div class="wind-details ${forecast.length > 8 ? 'many' : ''}">
      ${forecast.map((item) => {
        const dWindSpeed = this.speed(item.wind_speed);
        const gust = f.show_wind_gust === true ? this.speed(item.wind_gust_speed) : undefined;
        const color = f.wind_warning === true ? beaufortColor(speedToKmh(item.wind_speed, this.entitySpeedUnit)) : '';
        const label = f.show_wind_direction_label === true ? this.getWindDir(item.wind_bearing) : undefined;
        const icon = this.getWindDirIcon(item.wind_bearing);
        return html`
          <div class="wind-detail" title=${ifDefined(label)}>
            <div class="wind-line">
              <ha-icon class="wind-icon" icon="hass:${icon || 'help'}"></ha-icon>
              <span class="wind-speed" style=${color ? `color:${color};font-weight:600` : ''}>${Number.isFinite(dWindSpeed) ? dWindSpeed : '—'}</span>
              <span class="wind-unit">${unit}</span>
            </div>
            ${gust !== undefined ? html`<span class="wind-gust">↯ ${gust}</span>` : ''}
            ${label ? html`<span class="wind-label">${label}</span>` : ''}
          </div>
        `;
      })}
    </div>
  `;
}

renderLastUpdated() {
  const source = { updated: 'last_updated', reported: 'last_reported' }[this.config.last_changed_source] || 'last_changed';
  const lastUpdatedString = this.weather[source] ?? (source === 'last_changed' ? undefined : this.weather.last_updated);
  if (!this.config.show_last_changed || !Number.isFinite(Date.parse(lastUpdatedString))) return html``;
  const lastUpdatedTimestamp = new Date(lastUpdatedString).getTime();
  const currentTimestamp = Date.now();
  const timeDifference = currentTimestamp - lastUpdatedTimestamp;

  const minutesAgo = Math.floor(timeDifference / (1000 * 60));
  const hoursAgo = Math.floor(minutesAgo / 60);

  const formatter = new Intl.RelativeTimeFormat(this.language, { numeric: 'auto' });

  let formattedLastUpdated;

  if (hoursAgo > 0) {
    formattedLastUpdated = formatter.format(-hoursAgo, 'hour');
  } else {
    formattedLastUpdated = formatter.format(-minutesAgo, 'minute');
  }

  return html`
    <div class="updated">
      <div>
        ${formattedLastUpdated}
      </div>
    </div>
  `;
}

  _fire(type, detail, options) {
    const node = this.shadowRoot;
    options = options || {};
    detail = (detail === null || detail === undefined) ? {} : detail;
    const event = new Event(type, {
      bubbles: options.bubbles === undefined ? true : options.bubbles,
      cancelable: Boolean(options.cancelable),
      composed: options.composed === undefined ? true : options.composed
    });
    event.detail = detail;
    node.dispatchEvent(event);
    return event;
  }

  showMoreInfo(entity) {
    this._fire('hass-more-info', { entityId: entity });
  }
}

customElements.define('meteo-nexa-card', MeteoNexaCard);

console.info(`%c MeteoNexa Card %c ${CARD_VERSION} `, 'color:#101827;background:#00dcc8;font-weight:bold', 'color:#00dcc8;background:#101827');

window.customCards = window.customCards || [];
window.customCards.push({
  type: "meteo-nexa-card",
  name: "MeteoNexa Card",
  description: "Modern weather charts for Home Assistant: interactive forecast chart, compact and detailed layouts, hints and warnings.",
  preview: true,
  documentationURL: "https://github.com/Reluca/meteo-nexa-card",
});
