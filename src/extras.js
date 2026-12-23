// Hilfsfunktionen für Zusatzzeilen (extra_rows), "heute" hervorheben und Zusatzwerte im Kopfbereich.

const PREFIX = /^(\d{4}-\d{2}-\d{2})/;

/** Calendar day (YYYY-MM-DD) of a timestamp. A local midnight keeps the date it was written with. */
export function dayKey(value, timeZone) {
  if (typeof value === 'string') {
    const match = PREFIX.exec(value);
    if (match && (value.length === 10 || /^\d{4}-\d{2}-\d{2}[T ]00:00/.test(value))) return match[1];
  }
  const ms = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(ms)) return undefined;
  try {
    return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone }).format(ms);
  } catch {
    return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms);
  }
}

/** Index of today's entry in a daily forecast, -1 when today is not in the list. */
export function todayIndex(items, now, timeZone) {
  const today = dayKey(now, timeZone);
  return items.findIndex(item => dayKey(item.datetime, timeZone) === today);
}

/** Decimals from the config: whole number 0 to 6, anything else is ignored (undefined). */
export function decimalsOf(value) {
  const number = Number(value);
  return value !== undefined && value !== null && value !== '' && Number.isInteger(number) && number >= 0 && number <= 6
    ? number : undefined;
}

function listFrom(state, attribute) {
  if (!state) return [];
  const raw = attribute ? state.attributes?.[attribute] : state.attributes?.forecast ?? state.attributes?.days;
  return Array.isArray(raw) ? raw : [];
}

/**
 * Per forecast day, the matching value of one extra row, or null when there is none.
 * row: {entity, attribute, date_key = "date", value_key = "value", unit, decimals}
 * The values are matched by calendar date; days without a value stay empty so the columns still line up.
 */
export function extraRowValues(row, states, items, timeZone, format = value => String(value)) {
  const list = listFrom(states?.[row?.entity], row?.attribute);
  const dateKey = row?.date_key || 'date';
  const valueKey = row?.value_key || 'value';
  const byDay = new Map();
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue;
    const day = dayKey(entry[dateKey], timeZone);
    const raw = entry[valueKey];
    if (day === undefined || raw === undefined || raw === null || raw === '') continue;
    byDay.set(day, raw);
  }
  const decimals = decimalsOf(row?.decimals);
  return items.map(item => {
    const raw = byDay.get(dayKey(item.datetime, timeZone));
    if (raw === undefined) return null;
    const number = Number(raw);
    if (Number.isFinite(number) && typeof raw !== 'boolean') {
      return format(decimals === undefined ? number : Number(number.toFixed(decimals)), decimals);
    }
    return String(raw);
  });
}

/**
 * Values for the header: [{entity, attribute, name, icon, unit}] or plain entity ids.
 * Returns [{icon, name, text, entity}] for entries that have a usable value.
 */
export function headerValues(entries, states, format = value => String(value)) {
  if (!Array.isArray(entries)) return [];
  const result = [];
  for (const entry of entries) {
    const row = typeof entry === 'string' ? { entity: entry } : entry;
    if (!row || typeof row.entity !== 'string') continue;
    const state = states?.[row.entity];
    const raw = row.attribute ? state?.attributes?.[row.attribute] : state?.state;
    const missing = raw === undefined || raw === null || raw === '' || raw === 'unknown' || raw === 'unavailable';
    const unit = row.unit ?? (row.attribute ? '' : state?.attributes?.unit_of_measurement) ?? '';
    const decimals = decimalsOf(row.decimals);
    const number = Number(raw);
    const value = missing ? '—' : Number.isFinite(number) && typeof raw !== 'boolean' && raw !== ''
      ? format(decimals === undefined ? number : Number(number.toFixed(decimals)), decimals) : String(raw);
    result.push({
      entity: row.entity, icon: row.icon || state?.attributes?.icon, name: row.name ?? state?.attributes?.friendly_name ?? '',
      text: missing ? value : `${value}${unit ? ` ${unit}` : ''}`,
    });
  }
  return result;
}
