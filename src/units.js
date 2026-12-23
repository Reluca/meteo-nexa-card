// Einheiten, Windrichtung und Farbskalen. Reine Funktionen, ohne Zugriff auf die Karte (testbar).
import { cardinalDirectionsIcon } from './const.js';

const SPEED_TO_KMH = { 'km/h': 1, 'm/s': 3.6, 'mph': 1.609344, 'kn': 1.852, 'kt': 1.852, 'ft/s': 1.09728 };
const PRESSURE_TO_HPA = { hPa: 1, mbar: 1, Pa: 0.01, kPa: 10, bar: 1000, mmHg: 1.333224, inHg: 33.8639, psi: 68.9476 };
const BEAUFORT_LIMITS_KMH = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];

export function speedToKmh(value, unit) {
  const factor = SPEED_TO_KMH[unit];
  return Number.isFinite(Number(value)) && factor ? Number(value) * factor : undefined;
}

export function beaufortFromKmh(kmh) {
  if (!Number.isFinite(kmh)) return undefined;
  const index = BEAUFORT_LIMITS_KMH.findIndex(limit => kmh < limit);
  return index === -1 ? 12 : index;
}

/** Wind speed in the unit the card shows. Unknown source unit: value stays unchanged (rounded). */
export function convertSpeed(value, from, to) {
  const number = Number(value);
  if (value == null || value === '' || !Number.isFinite(number)) return undefined;
  if (!to || to === from) return Math.round(number);
  const kmh = speedToKmh(number, from);
  if (kmh === undefined) return to === 'Bft' ? undefined : Math.round(number);
  if (to === 'Bft') return beaufortFromKmh(kmh);
  return SPEED_TO_KMH[to] ? Math.round(kmh / SPEED_TO_KMH[to]) : Math.round(number);
}

export function convertPressure(value, from, to) {
  const number = Number(value);
  if (value == null || value === '' || !Number.isFinite(number)) return undefined;
  const target = to || from;
  const hpa = PRESSURE_TO_HPA[from] ? number * PRESSURE_TO_HPA[from] : undefined;
  let result = number;
  if (target !== from && hpa !== undefined && PRESSURE_TO_HPA[target]) result = hpa / PRESSURE_TO_HPA[target];
  return target === 'inHg' ? Number(result.toFixed(2)) : Math.round(result);
}

const COMPASS_16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

/** Bearing as degrees (0-360). Accepts degrees or compass names (N ... NNW). */
export function bearingToDegrees(bearing) {
  if (typeof bearing === 'number' && Number.isFinite(bearing)) return ((bearing % 360) + 360) % 360;
  if (typeof bearing === 'string' && bearing.trim() !== '') {
    if (Number.isFinite(Number(bearing))) return ((Number(bearing) % 360) + 360) % 360;
    const index = COMPASS_16.indexOf(bearing.trim().toUpperCase());
    if (index >= 0) return index * 22.5;
  }
  return undefined;
}

/** mdi icon name (without prefix) of the arrow showing where the wind blows to. */
export function windArrowIcon(bearing) {
  const degrees = bearingToDegrees(bearing);
  if (degrees === undefined) return undefined;
  return cardinalDirectionsIcon[Math.floor((degrees + 22.5) / 45) % 8];
}

/** Index 0-15 in the 16-point rose for locale.cardinalDirections. */
export function compassIndex(bearing) {
  const degrees = bearingToDegrees(bearing);
  return degrees === undefined ? undefined : Math.floor((degrees + 11.25) / 22.5) % 16;
}

const BEAUFORT_COLORS = ['', '', '', '', '#8bc34a', '#9e9d24', '#e09b00', '#ff9800', '#ff5722', '#e53935', '#c62828', '#8e0000', '#6a0000'];
export function beaufortColor(kmh) {
  const scale = beaufortFromKmh(kmh);
  return scale === undefined ? '' : BEAUFORT_COLORS[scale];
}

// Comfort colours (6 steps, thresholds in degrees Celsius).
const COMFORT = [
  [0, '#4f8df5'], [8, '#3bb8d9'], [16, '#43b581'], [23, '#d19a00'], [29, '#f5862b'], [Infinity, '#e5483f'],
];
export function comfortColor(temperature, unit = '°C') {
  const celsius = /f/i.test(unit) ? (Number(temperature) - 32) * 5 / 9 : Number(temperature);
  if (!Number.isFinite(celsius)) return COMFORT[2][1];
  return COMFORT.find(([limit]) => celsius < limit)[1];
}
