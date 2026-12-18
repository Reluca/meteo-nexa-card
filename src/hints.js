// Automatische Wetterhinweise aus den vorhandenen Vorhersagedaten (ohne KI, reine Regeln).
import { speedToKmh } from './units.js';

const RAIN_CONDITIONS = new Set(['rainy', 'pouring', 'lightning-rainy', 'snowy-rainy', 'hail']);
const SNOW_CONDITIONS = new Set(['snowy']);
const HOUR = 3600000;

function rainKind(item) {
  if (SNOW_CONDITIONS.has(item.condition)) return 'snow';
  const amount = Number(item.precipitation);
  if (RAIN_CONDITIONS.has(item.condition) || (Number.isFinite(amount) && amount >= 0.1)) return 'rain';
  return null;
}

/**
 * hourly: [{datetime, temperature, precipitation, condition, wind_speed, wind_gust_speed}], sorted by time.
 * Returns [{id, params}] (texts come from the locale in the card).
 */
export function computeHints({ hourly = [], now = Date.now(), speedUnit = 'km/h', sun, options = {} }) {
  const hints = [];
  const items = hourly.filter(item => Number.isFinite(Date.parse(item.datetime)) && Date.parse(item.datetime) >= now - HOUR);
  const lookahead = (options.rain_lookahead_hours ?? 24) * HOUR;
  const upcoming = items.filter(item => Date.parse(item.datetime) <= now + lookahead);

  if (upcoming.length) {
    const first = upcoming[0];
    const rainingNow = rainKind(first);
    if (rainingNow) {
      const end = upcoming.find(item => !rainKind(item));
      if (end) hints.push({ id: rainingNow === 'snow' ? 'hintSnowEnds' : 'hintRainEnds', params: { time: Date.parse(end.datetime) } });
    } else {
      const start = upcoming.find(item => rainKind(item));
      if (start) hints.push({ id: rainKind(start) === 'snow' ? 'hintSnowStarts' : 'hintRainStarts', params: { time: Date.parse(start.datetime) } });
    }
  }

  const drop = options.temperature_drop ?? 4;
  const window = items.filter(item => Date.parse(item.datetime) <= now + 3 * HOUR && Number.isFinite(Number(item.temperature)));
  if (window.length >= 2) {
    const start = Number(window[0].temperature);
    const temperatures = window.slice(1).map(item => Number(item.temperature));
    const lowest = Math.min(...temperatures);
    const highest = Math.max(...temperatures);
    if (start - lowest >= drop) hints.push({ id: 'hintTempDrop', params: { delta: Math.round(start - lowest), hours: 3 } });
    else if (highest - start >= drop) hints.push({ id: 'hintTempRise', params: { delta: Math.round(highest - start), hours: 3 } });
  }

  const gustLimit = options.gust_kmh ?? 50;
  const endOfDay = new Date(now); endOfDay.setHours(23, 59, 59, 999);
  let peak;
  for (const item of items) {
    if (Date.parse(item.datetime) > endOfDay.getTime()) break;
    const kmh = speedToKmh(item.wind_gust_speed ?? item.wind_speed, speedUnit);
    if (kmh !== undefined && (!peak || kmh > peak.kmh)) peak = { kmh, time: Date.parse(item.datetime) };
  }
  if (peak && peak.kmh >= gustLimit) hints.push({ id: 'hintGusts', params: { kmh: Math.round(peak.kmh), time: peak.time } });

  const rising = Date.parse(sun?.attributes?.next_rising);
  const setting = Date.parse(sun?.attributes?.next_setting);
  if (Number.isFinite(setting) && Number.isFinite(rising)) {
    if (rising > setting && setting - now <= 6 * HOUR && setting > now) hints.push({ id: 'hintSunset', params: { time: setting } });
    else if (setting > rising && rising - now <= 3 * HOUR && rising > now) hints.push({ id: 'hintSunrise', params: { time: rising } });
  }
  return hints;
}
