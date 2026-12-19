// Vergleichsquelle: Vorhersagen einer zweiten Wetter-Entity den Zeitpunkten der Hauptkarte zuordnen.
const slotKey = (datetime, hourly, timeZone) => {
  const time = Date.parse(datetime);
  if (!Number.isFinite(time)) return null;
  // daily: calendar day (providers use different times of day), hourly: the hour
  if (hourly) return String(Math.round(time / 3600000));
  return new Date(time).toLocaleDateString('en-CA', { timeZone });
};

/** Items of `other` for every item of `main` (null where the other source has no value). */
export function alignForecast(main, other, hourly, timeZone) {
  const bySlot = new Map();
  for (const item of other || []) {
    const key = slotKey(item.datetime, hourly, timeZone);
    if (key !== null && !bySlot.has(key)) bySlot.set(key, item);
  }
  return (main || []).map(item => bySlot.get(slotKey(item.datetime, hourly, timeZone)) || null);
}
