// Luftqualität: Stufen (Europäischer EAQI oder US-AQI) und Werte aus Entities lesen.
const EU_BOUNDS = [20, 40, 60, 80, 100];
const US_BOUNDS = [50, 100, 150, 200, 300];
export const EU_LEVELS = ['aqiGood', 'aqiFair', 'aqiModerate', 'aqiPoor', 'aqiVeryPoor', 'aqiExtremelyPoor'];
export const US_LEVELS = ['aqiGood', 'aqiModerate', 'aqiSensitive', 'aqiUnhealthy', 'aqiVeryUnhealthy', 'aqiHazardous'];
// EEA colours for EAQI, EPA colours for the US index.
const EU_COLORS = ['#50f0e6', '#50ccaa', '#f0e641', '#ff5050', '#960032', '#7d2181'];
const US_COLORS = ['#00e400', '#ffff00', '#ff7e00', '#ff0000', '#8f3f97', '#7e0023'];

/** Level of an index value: index 0..5, text key, colour. */
export function aqiLevel(value, scale = 'eu') {
  const us = scale === 'us';
  const bounds = us ? US_BOUNDS : EU_BOUNDS;
  const index = bounds.filter(bound => value > bound).length;
  return { index, key: (us ? US_LEVELS : EU_LEVELS)[index], color: (us ? US_COLORS : EU_COLORS)[index] };
}

const number = raw => {
  if (raw == null || raw === '' || raw === 'unknown' || raw === 'unavailable') return undefined;
  return Number.isFinite(Number(raw)) ? Number(raw) : undefined;
};

/** Detail values: option sensors win over attributes of the air quality entity. */
const DETAILS = [
  ['pm25', 'PM2.5', 'particulate_matter_2_5'], ['pm10', 'PM10', 'particulate_matter_10'],
  ['ozone', 'O₃', 'ozone'], ['no2', 'NO₂', 'nitrogen_dioxide'], ['so2', 'SO₂', 'sulphur_dioxide'],
];

/** Air quality data for the card, null when nothing is configured. */
export function readAir(states, config) {
  const entityId = config.air_quality;
  const hasDetailSensors = DETAILS.some(([option]) => config[option]) || (config.pollen || []).length;
  if (!entityId && !hasDetailSensors) return null;
  const entity = entityId ? states[entityId] : null;
  const attributes = entity?.attributes || {};
  const value = number(entity?.state) ?? number(attributes.air_quality_index);
  const details = [];
  for (const [option, label, attribute] of DETAILS) {
    const sensor = config[option] ? states[config[option]] : null;
    const detailValue = config[option] ? number(sensor?.state) : number(attributes[attribute]);
    if (!config[option] && detailValue === undefined) continue;
    details.push({ label, value: detailValue, unit: sensor?.attributes?.unit_of_measurement || attributes[`${attribute}_unit`] || 'µg/m³', entity: config[option] });
  }
  const pollen = (Array.isArray(config.pollen) ? config.pollen : []).map(id => ({
    label: states[id]?.attributes?.friendly_name || id, value: number(states[id]?.state),
    unit: states[id]?.attributes?.unit_of_measurement || '', entity: id,
  }));
  return { entity: entityId, value, scale: config.aqi_scale === 'us' ? 'us' : 'eu', details, pollen };
}
