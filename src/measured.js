// Gemessene Temperatur gegen den Vorhersagewert für jetzt vergleichen.
const MAX_GAP_MS = 90 * 60000;

const finite = value => value != null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : undefined;

/** Converts between °C and °F; other or equal units are returned unchanged. */
export function convertTemperature(value, from, to) {
  if (from === to || !from || !to) return value;
  if (from === '°C' && to === '°F') return value * 9 / 5 + 32;
  if (from === '°F' && to === '°C') return (value - 32) * 5 / 9;
  return value;
}

/** Hourly forecast entry closest to `now` (at most 90 minutes away), or null. */
export function currentSlot(items, now = Date.now()) {
  let best = null;
  let bestGap = Infinity;
  for (const item of items || []) {
    const gap = Math.abs(Date.parse(item.datetime) - now);
    if (Number.isFinite(gap) && gap < bestGap && finite(item.temperature) !== undefined) { best = item; bestGap = gap; }
  }
  return bestGap <= MAX_GAP_MS ? best : null;
}

/** { measured, forecast, delta } in the unit of the weather entity, or null when a value is missing. */
export function measuredDeviation({ state, unit, entityUnit, items, now }) {
  const raw = ['unknown', 'unavailable'].includes(state) ? undefined : finite(state);
  const slot = currentSlot(items, now);
  if (raw === undefined || !slot) return null;
  const measured = Math.round(convertTemperature(raw, unit, entityUnit) * 10) / 10;
  const forecast = Math.round(Number(slot.temperature) * 10) / 10;
  return { measured, forecast, delta: Math.round((measured - forecast) * 10) / 10 };
}
