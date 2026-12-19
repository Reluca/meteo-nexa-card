// Mondphase aus dem Datum (Meeus, Astronomical Algorithms, Kap. 49, Hauptterme): Neu- und Vollmond auf wenige Minuten genau.
const RAD = Math.PI / 180;
const UNIX_EPOCH_JD = 2440587.5;

export const MOON_PHASE_KEYS = [
  'moonNew', 'moonWaxingCrescent', 'moonFirstQuarter', 'moonWaxingGibbous',
  'moonFull', 'moonWaningGibbous', 'moonLastQuarter', 'moonWaningCrescent',
];
export const MOON_ICONS = [
  'mdi:moon-new', 'mdi:moon-waxing-crescent', 'mdi:moon-first-quarter', 'mdi:moon-waxing-gibbous',
  'mdi:moon-full', 'mdi:moon-waning-gibbous', 'mdi:moon-last-quarter', 'mdi:moon-waning-crescent',
];
// States of the Home Assistant "Moon" integration.
const SENSOR_PHASES = {
  new_moon: 0, waxing_crescent: 1, first_quarter: 2, waxing_gibbous: 3,
  full_moon: 4, waning_gibbous: 5, last_quarter: 6, waning_crescent: 7,
};

const toJd = date => date.getTime() / 86400000 + UNIX_EPOCH_JD;
const fromJd = jd => new Date((jd - UNIX_EPOCH_JD) * 86400000);

/** Julian day of the new moon (whole k) or full moon (k + 0.5). */
function phaseJd(k) {
  const T = k / 1236.85;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const M = (2.5534 + 29.1053567 * k - 0.0000014 * T * T) * RAD;
  const Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T * T) * RAD;
  const F = (160.7108 + 390.67050284 * k - 0.0016118 * T * T) * RAD;
  const full = Math.abs(k - Math.round(k)) > 0.25;
  const c = full
    ? [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209]
    : [-0.4072, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208];
  const correction = c[0] * Math.sin(Mp) + c[1] * E * Math.sin(M) + c[2] * Math.sin(2 * Mp) + c[3] * Math.sin(2 * F)
    + c[4] * E * Math.sin(Mp - M) + c[5] * E * Math.sin(Mp + M) + c[6] * E * E * Math.sin(2 * M)
    - 0.00111 * Math.sin(Mp - 2 * F) - 0.00057 * Math.sin(Mp + 2 * F) + 0.00056 * E * Math.sin(2 * Mp + M)
    - 0.00042 * Math.sin(3 * Mp) + 0.00042 * E * Math.sin(M + 2 * F) + 0.00038 * E * Math.sin(M - 2 * F)
    - 0.00024 * E * Math.sin(2 * Mp - M);
  const jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T ** 3 + 0.00000000073 * T ** 4;
  return jde + correction;
}

const kNear = date => Math.floor((date.getUTCFullYear() + (date.getUTCMonth() + 0.5) / 12 - 2000) * 12.3685);

/** Phase 0..7, fraction of the cycle (0 = new moon, 0.5 = full moon) and illumination in percent. */
export function moonPhase(date = new Date()) {
  // Elongation of the moon from the sun with the main corrections (Meeus, chapter 48).
  const T = (toJd(date) - 2451545) / 36525;
  const D = (297.8501921 + 445267.1114034 * T - 0.0018819 * T * T) * RAD;
  const M = (357.5291092 + 35999.0502909 * T) * RAD;
  const Mp = (134.9633964 + 477198.8675055 * T + 0.0087414 * T * T) * RAD;
  const elongation = D + RAD * (6.289 * Math.sin(Mp) - 2.1 * Math.sin(M) + 1.274 * Math.sin(2 * D - Mp)
    + 0.658 * Math.sin(2 * D) + 0.214 * Math.sin(2 * Mp) + 0.11 * Math.sin(D));
  const fraction = (((elongation / (2 * Math.PI)) % 1) + 1) % 1;
  const edges = [0.0339, 0.2161, 0.2839, 0.4661, 0.5339, 0.7161, 0.7839, 0.9661];
  const index = edges.findIndex(edge => fraction < edge);
  // Just after (index 0) and just before (-1) a new moon are both "new moon".
  const phase = index === -1 ? 0 : index;
  return { phase, fraction, illumination: Math.round((1 - Math.cos(2 * Math.PI * fraction)) / 2 * 100) };
}

/** Next full and next new moon after `date`. */
export function nextMoonEvents(date = new Date()) {
  const jd = toJd(date);
  const find = offset => {
    let k = kNear(date) - 2 + offset;
    while (phaseJd(k) <= jd) k += 1;
    return fromJd(phaseJd(k));
  };
  return { full: find(0.5), new: find(0) };
}

/** Phase index from a state of the Moon integration, undefined if unknown. */
export function phaseFromSensor(state) {
  return SENSOR_PHASES[state];
}
