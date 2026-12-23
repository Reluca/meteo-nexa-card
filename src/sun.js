// Sonnenstand und Sonnenauf-/untergang für eine eigene Position (NOAA-Näherung, Genauigkeit etwa eine Minute).
// Wird nur benutzt, wenn eine eigene Position konfiguriert ist oder die Entität sun.sun fehlt.

const RAD = Math.PI / 180;
const HORIZON = -0.833; // Grad: Sonnenscheibe und Refraktion
const STEP = 10 * 60000;
const SPAN = 49 * 3600000;

function solarValues(ms) {
  const jd = ms / 86400000 + 2440587.5;
  const t = (jd - 2451545) / 36525;
  const l0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
  const m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const mr = m * RAD;
  const c = Math.sin(mr) * (1.914602 - t * (0.004817 + 0.000014 * t))
    + Math.sin(2 * mr) * (0.019993 - 0.000101 * t) + Math.sin(3 * mr) * 0.000289;
  const omega = 125.04 - 1934.136 * t;
  const lambda = l0 + c - 0.00569 - 0.00478 * Math.sin(omega * RAD);
  const epsilon = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60
    + 0.00256 * Math.cos(omega * RAD);
  const declination = Math.asin(Math.sin(epsilon * RAD) * Math.sin(lambda * RAD));
  const y = Math.tan(epsilon * RAD / 2) ** 2;
  const l0r = l0 * RAD;
  const equation = 4 * (y * Math.sin(2 * l0r) - 2 * e * Math.sin(mr) + 4 * e * y * Math.sin(mr) * Math.cos(2 * l0r)
    - 0.5 * y * y * Math.sin(4 * l0r) - 1.25 * e * e * Math.sin(2 * mr)) / RAD;
  return { declination, equation };
}

/** Sun elevation in degrees above the horizon for a position (degrees, east positive) and a time (ms). */
export function sunElevation(latitude, longitude, ms) {
  const { declination, equation } = solarValues(ms);
  const date = new Date(ms);
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const hourAngle = ((utcMinutes + equation + 4 * longitude) / 4 - 180) * RAD;
  const lat = latitude * RAD;
  const cosZenith = Math.sin(lat) * Math.sin(declination) + Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle);
  return 90 - Math.acos(Math.max(-1, Math.min(1, cosZenith))) / RAD;
}

/**
 * Same shape as the state of the Home Assistant sun entity: next rising and setting after `now`,
 * the elevation and the state. Rising or setting is null when the sun does not cross the horizon (polar day or night).
 */
export function computeSun(latitude, longitude, now = Date.now()) {
  const above = ms => sunElevation(latitude, longitude, ms) - HORIZON;
  let rising = null;
  let setting = null;
  let previous = above(now);
  for (let time = now + STEP; time <= now + SPAN && (rising === null || setting === null); time += STEP) {
    const value = above(time);
    if ((previous < 0) !== (value < 0)) {
      let low = time - STEP;
      let high = time;
      for (let i = 0; i < 12; i++) {
        const middle = (low + high) / 2;
        if ((above(middle) < 0) === (previous < 0)) low = middle; else high = middle;
      }
      const crossing = Math.round(high / 1000) * 1000;
      if (previous < 0 && rising === null) rising = crossing;
      if (previous >= 0 && setting === null) setting = crossing;
    }
    previous = value;
  }
  const elevation = sunElevation(latitude, longitude, now);
  return {
    state: elevation > HORIZON ? 'above_horizon' : 'below_horizon',
    attributes: {
      next_rising: rising === null ? undefined : new Date(rising).toISOString(),
      next_setting: setting === null ? undefined : new Date(setting).toISOString(),
      elevation: Math.round(elevation * 100) / 100,
      calculated: true,
    },
  };
}

/** Number from a config value, undefined when empty or not a number (also rejects values out of range). */
export function coordinate(value, limit) {
  if (value === undefined || value === null || value === '') return undefined;
  const number = Number(value);
  return Number.isFinite(number) && Math.abs(number) <= limit ? number : undefined;
}
