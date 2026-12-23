// Texts of the visual editor. The English text is also the key: the editor code keeps English
// strings and `translateEditor()` replaces them. Every language array has the same order and
// length as EN (checked by tests/unit/editor-texts.test.mjs). Machine translations, not reviewed
// by native speakers.
import group1 from './editor-texts-1.js';
import group2 from './editor-texts-2.js';
import group3 from './editor-texts-3.js';

export const EN = [
  'Show main section', 'Show temperature', 'Show current condition', 'Show attributes', 'Show humidity',
  'Show pressure', 'Show sun', 'Show wind direction', 'Show wind speed', 'Show feels like temperature',
  'Show description', 'Show dew point', 'Show wind gust speed', 'Show visibility', 'Show when last data changed',
  'Use 12-hour format', 'Autoscroll', 'Show current time', 'Show sun elevation', 'Temperature',
  'Feels like temperature', 'Description', 'Pressure', 'Humidity', 'UV index',
  'Wind bearing', 'Wind speed', 'Dew point', 'Wind gust speed', 'Visibility',
  'Show seconds', 'Show day', 'Show date', 'Time text size', 'Day and date text size',
  'Use animated icons', 'Icon style', 'Style 1', 'Style 2', 'Accent colour (default #00dcc8)',
  'Compact below width (px)', 'Icon size', 'Current temperature font size', 'Custom icon path', 'Language',
  'HA default', 'Show daily/hourly switch', 'Auto-rotate every (seconds, 0 = off)', 'Hourly range', 'Automatic (card width)',
  '12 hours', '24 hours', '48 hours', 'Daily range (days, 0 = automatic)', 'Show condition icons',
  'Show wind forecast', 'Colour wind by Beaufort force', 'Show wind direction names', 'Show wind gusts in forecast', 'Compact precipitation labels',
  'Round temperatures', 'Disable chart animation', 'Precipitation type', 'Rainfall', 'Probability',
  'Show precipitation probability', 'Precipitation bar size (%)', 'Labels font size', 'Chart height', 'Number of forecasts (0 = automatic)',
  'Interactive chart (touch and hover)', 'Mark the current time (hourly)', 'Shade the night (hourly)', 'Fill between high and low temperature', 'Show precipitation probability as a line',
  'Show wind speed and gusts in the chart', 'Temperature colours', 'Classic (two colours)', 'Comfort scale (6 steps)', 'Temperature line',
  'Solid', 'Dashed', 'High temperature colour', 'Low temperature colour', 'Precipitation colour',
  'Show automatic weather hints', 'Hint: temperature change (degrees in 3 h)', 'Hint: gusts from (km/h)', 'Hint: rain look-ahead (hours)',
  'Weather warnings (for example from the German Weather Service integration): enter one or more entity IDs, separated by commas.',
  'Warning entities', 'Maximum warnings shown', 'Tap action', 'Hold action', 'Double tap action',
  'Default', 'None', 'More info', 'Navigate', 'Open URL',
  'Toggle', 'Perform action', 'path', 'URL', 'action (domain.service)',
  'Actions apply to the current weather section and the forecast icon row. Default: tap opens more info.',
  'Leave a field empty to use the weather entity. Enter a sensor entity ID or select a suggestion.',
  'Weather entity', 'Select a weather entity', 'Title', 'Layout', 'Detailed',
  'Compact', 'Automatic (by card width)', 'Forecast type', 'Daily', 'Hourly',
  'Chart style', 'Settings pages', 'Main', 'Forecast', 'Chart',
  'Hints and warnings', 'Actions', 'Units', 'Alternate entities', 'Pressure unit',
  'Wind speed unit', 'Weather entity default', 'Show UV index',
    'Large view', 'Small card', 'Show expand icon', 'Open on double click or double tap', 'Inherit unset options from the small card', 'The large view has its own settings. Fields left empty follow the small card unless inheriting is switched off.', 'Open large view',
    'Show moon phase', 'Show next full and new moon', 'Moon phase sensor (optional, Moon integration)', 'Air quality', 'Air quality entity or AQI sensor', 'Fine dust PM2.5 sensor', 'Fine dust PM10 sensor', 'Ozone sensor', 'Nitrogen dioxide sensor', 'Sulphur dioxide sensor', 'Pollen sensors (separated by commas)', 'AQI scale', 'European (EAQI)', 'US (AQI)', 'Show air quality details', 'Comparison weather entity (second source)',
    'Measured temperature sensor (compared with the forecast)', 'Show forecast table', 'Show zoom buttons',
    'Show leading zero in hours', 'Last changed source', 'Condition changed', 'Any attribute changed', 'Last reported', 'Sun latitude (empty = Home Assistant)', 'Sun longitude (empty = Home Assistant)', 'Sun time zone (for example Europe/Berlin)', 'Header layout', 'Classic (compact)', 'Highlight today (daily forecast)', 'Description attribute (for example content)',
];

const TRANSLATIONS = { ...group1, ...group2, ...group3 };
const TABLES = {};
for (const [code, list] of Object.entries(TRANSLATIONS)) {
  TABLES[code] = new Map(EN.map((text, index) => [text, list[index]]));
}

export const EDITOR_LANGUAGES = ['en', ...Object.keys(TRANSLATIONS)];
export const EDITOR_TRANSLATIONS = TRANSLATIONS;

/** Translate an English editor text into `language` (HA language code, e.g. "de" or "pt-BR"). */
export function translateEditor(text, language) {
  const base = String(language || 'en').toLowerCase().split(/[-_]/)[0];
  const code = base === 'no' ? 'nb' : base;
  return TABLES[code]?.get(text) ?? text;
}
