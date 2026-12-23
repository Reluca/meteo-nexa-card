# Changelog

## 1.2.0 (2026-12-23)
**Highlights:** closes the remaining gaps to other forks of the original card. Everything is optional; existing
configurations keep working unchanged. Ideas were re-implemented from scratch, see `docs/audit-w4mhi.md`.

- New `last_changed_source` (`changed`, `updated`, `reported`) for the "last changed" line.
- New own position for the sun: `sun_latitude`, `sun_longitude`, `sun_timezone`. The times are calculated in the card; without `sun.sun` the Home Assistant home position is used.
- New `forecast.extra_rows`: per-day values from a list attribute of any entity under the daily forecast.
- New `forecast.highlight_today` and `highlight_today_color`.
- New `description_attribute`, `show_hour_leading_zero`, `header_layout: classic` and `extra_values` (additional entities in the header).
- A forecast without any wind values no longer shows a row of dashes.
- Yellow tones of the comfort scale and the Beaufort colours darkened for light themes.
- Editor: new fields in all languages.
- Tests: new unit tests (sun, extra values) and browser tests (`tests/v12.spec.js`).
- Docs: new section in `docs/options.md`; screenshots of the classic header and the extra rows. **Mention the new options in the release notes.**

## 1.1.0 (2026-12-19)
**Highlights:** large view, moon phase, air quality and pollen, comparison source, forecast table with zoom, measured
temperature against forecast. New guide with ready-to-use YAML for the data sources. Everything is optional; existing
configurations keep working unchanged.

- New note under the chart when the weather entity delivers fewer days or hours than `days`, `hours` or `number_of_forecasts` ask for.
- New **forecast table** (`forecast.show_table`) and **zoom buttons** (`forecast.zoom`), on by default in the large view.
- New **measured against forecast** chip (`measured_temperature`): own sensor, forecast value for now and deviation.
- New **moon phase** (`show_moon`): icon, name and illumination calculated in the card; next full and new moon (`show_moon_events`); optional sensor of the Moon integration (`moon`). Phase names in all languages.
- New **air quality** (`air_quality`, `pm25`, `pm10`, `ozone`, `no2`, `so2`, `pollen`, `aqi_scale`, `show_air_quality_details`): chip with level and colour (European EAQI or US AQI), details for fine dust, gases and pollen. Editor page "Air quality".
- New **comparison source** (`forecast.compare_entity`): temperature of a second weather entity as dashed lines with legend and difference in the tooltip.
- The large view shows moon events and air quality details by default.
- Docs: new page [data sources](docs/data-sources.md) with step-by-step instructions and ready-to-use YAML examples in `examples/` for extra weather sensors and for air quality and pollen (Open-Meteo, free, no API key). **Mention these examples in the release notes.**
- Docs: note that `days`, `hours` and `number_of_forecasts` only limit the display; the weather entity decides how many entries exist.
- New **large view**: expand icon (optional double click or double tap) opens a dialog with a second card that has its own settings in the `expanded:` block. Every card option can be set there; unset options follow the small card, or start from defaults with `expanded.inherit: false`. The small card is not changed.
- New action `expand` for `tap_action`, `hold_action` and `double_tap_action`.
- Editor: switch between "Small card" and "Large view" and edit all pages for either (all languages).

## 1.0.0 (2026-12-18)
- Modes `detailed`, `compact`, `auto` (by card width), responsive sizes.
- Interactive chart: crosshair, enriched tooltip, "now" line, optional night shading.
- Daily/hourly toggle, auto-rotation, `hours` / `days` ranges.
- Chart options: comfort colours, dashed lines, high/low fill, probability line, wind and gust lines.
- Wind: compass names, gusts, Beaufort colouring; unit conversion module (km/h, m/s, mph, Bft; hPa, mmHg, inHg).
- Automatic hints from the hourly forecast; weather warning banners (DWD style entities).
- Tap, hold and double tap actions.
- Editor: new pages "Chart", "Hints and warnings", "Actions".
- Fixes: server time zone for weekday names and hours; compass names for WNW and NNW; dense 24 to 48 hour charts.
- All new texts translated into every supported language (machine translation, feedback welcome); version banner in the browser console.
- Visual editor follows the Home Assistant language (all 23 languages, machine translation).
- Fix: in sections dashboards the card no longer overlaps the cards below it (automatic grid height; `getCardSize` follows the real height in masonry layouts).
- Optional values that are switched on but missing in the weather entity (feels like, description, dew point, visibility, gusts) now show a dash instead of nothing.
- New option `show_uv` (default on) to hide the UV index.
- Daily/hourly chips sit in front of the weather hints in the same row and have the height of the hint chips; warnings stay at the top.
- The daily/hourly toggle looks like the hint chips (same background, border and height, with calendar and clock icons); the active one has the chip background, the inactive one is greyed out.
- The date under the clock is shown as DD.MM.YYYY and centred below the time.
- Rain and snow hints look 24 hours ahead by default (was 12) and name the weekday when the time is not today.
- Tests: 26 unit tests and 128 browser tests (including a matrix of 67 settings); screenshot tooling against a local Home Assistant.
- Credits for the animated icons (Meteocons, MIT; amCharts, CC BY 4.0).
- Documentation: options, modes, audit, third-party licences, release checklist.

## 0.1.0
- First MeteoNexa Card build, based on VAdamec/weather-chart-card v2.5.0 (itself a fork of mlamberts78/weather-chart-card V2.4.11).
- Renamed card type and elements to `meteo-nexa-card`; output file `dist/meteo-nexa-card.js`.
- New icon, logo and banner (`images/`).
- Functionality unchanged from the compatibility fork (Home Assistant 2026.10).
