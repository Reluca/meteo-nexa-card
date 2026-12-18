# Changelog

## 1.0.0 (unreleased)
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

## 0.1.0 (unreleased)
- First MeteoNexa Card build, based on VAdamec/weather-chart-card v2.5.0 (itself a fork of mlamberts78/weather-chart-card V2.4.11).
- Renamed card type and elements to `meteo-nexa-card`; output file `dist/meteo-nexa-card.js`.
- New icon, logo and banner (`images/`).
- Functionality unchanged from the compatibility fork (Home Assistant 2026.10).
