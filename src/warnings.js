// Wetterwarnungen aus Entitäten lesen (zuerst DWD "Deutscher Wetterdienst"-Warnungen, sonst allgemein).
const LEVEL_NAMES = { minor: 1, moderate: 2, severe: 3, extreme: 4, yellow: 1, orange: 2, red: 3, violet: 4 };

function toLevel(value) {
  if (value == null) return undefined;
  const number = Number(value);
  if (Number.isFinite(number)) return Math.min(4, Math.max(0, Math.round(number)));
  return LEVEL_NAMES[String(value).toLowerCase()];
}

/** Returns [{entity, level 1-4, title, start, end, description}] sorted by level (highest first). */
export function parseWarnings(states, entityIds) {
  const result = [];
  for (const entity of entityIds || []) {
    const state = states?.[entity];
    if (!state || ['unavailable', 'unknown', 'none', 'off', ''].includes(state.state)) continue;
    const attributes = state.attributes || {};
    const numbered = Object.keys(attributes).map(key => /^warning_(\d+)_name$/.exec(key)).filter(Boolean).map(match => match[1]);
    if (numbered.length) {
      for (const n of numbered) {
        const level = toLevel(attributes[`warning_${n}_level`]) ?? toLevel(state.state) ?? 1;
        if (level < 1) continue;
        result.push({
          entity, level, title: String(attributes[`warning_${n}_headline`] || attributes[`warning_${n}_name`]),
          start: attributes[`warning_${n}_start`], end: attributes[`warning_${n}_end`],
          description: attributes[`warning_${n}_description`],
        });
      }
      continue;
    }
    const level = toLevel(attributes.level ?? attributes.severity ?? attributes.warning_level)
      ?? toLevel(state.state) ?? (state.state === 'on' ? 1 : undefined);
    if (!level || level < 1) continue;
    result.push({
      entity, level,
      title: String(attributes.headline || attributes.event || attributes.title || attributes.friendly_name || entity),
      start: attributes.start ?? attributes.onset, end: attributes.end ?? attributes.expires,
      description: attributes.description,
    });
  }
  const seen = new Set();
  return result.filter(item => { const key = `${item.title}|${item.start}`; if (seen.has(key)) return false; seen.add(key); return true; })
    .sort((a, b) => b.level - a.level);
}
