# MeteoNexa Card 1.1.0

A big feature release. Everything is optional; existing configurations keep working unchanged.

![Large view](https://raw.githubusercontent.com/Reluca/meteo-nexa-card/v1.1.0/images/screenshots/large-view-light.png)

## New

- 🔍 **Large view**: the expand icon opens a large dialog with its own, fully independent settings (`expanded:`): longer period, more series, other layout. New action `expand`; double tap optional. [Details](docs/large-view.md)
- 🌙 **Moon phase** (`show_moon`): phase, illumination, next full and new moon, calculated in the card.
- 🍃 **Air quality and pollen** (`air_quality`, `pm25`, `pm10`, `ozone`, `no2`, `so2`, `pollen`): chip with EAQI or US AQI level and colour, details for fine dust, gases and pollen. New editor page.
- 📈 **Comparison source** (`forecast.compare_entity`): a second weather entity as dashed line, difference in the tooltip.
- 📋 **Forecast table and zoom** (`forecast.show_table`, `forecast.zoom`): on by default in the large view.
- 🌡️ **Measured against forecast** (`measured_temperature`): your outdoor sensor against the forecast, with the deviation.
- ℹ️ **Note under the chart** when the weather entity delivers fewer days or hours than configured.
- The visual editor has a "Small card / Large view" switch and all new texts in all 23 languages (machine translation, feedback welcome).

## Where do I get the data? Examples included

New guide **[docs/data-sources.md](docs/data-sources.md)** with step-by-step instructions and ready-to-use YAML in
**[`examples/`](examples/)** for extra weather sensors (feels like, dew point, gusts, UV, pressure, humidity) and for
**air quality and pollen** (Open-Meteo, free, no API key).

## Notes

- Tested: 51 unit and 159 browser tests, and a manual test in a real Home Assistant.
- The weather entity decides how many days or hours exist; `days` and `hours` only limit the display.

Installation and migration: see the [README](README.md). Feedback and bugs: [issues](https://github.com/Reluca/meteo-nexa-card/issues).
