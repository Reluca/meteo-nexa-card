# MeteoNexa Card 1.2.0

Closes the remaining gaps to other forks of the original card. Everything is optional; existing configurations keep working unchanged.

![Classic header](https://raw.githubusercontent.com/Reluca/meteo-nexa-card/v1.2.0/images/screenshots/classic-header-light.png)

## New

- 🧭 **Classic header** (`header_layout: classic`): icon, temperature and clock, day and date in one compact line.
- ➕ **Extra values** (`extra_values`): additional entities or attributes in the header; tap opens more info.
- 📊 **Extra rows** (`forecast.extra_rows`): one value per day under the daily forecast, read from a list attribute of any entity (sunshine hours, PV forecast, ...). Matched by calendar date, days without a value stay empty.
- 📅 **Highlight today** (`forecast.highlight_today`, `highlight_today_color`): band behind today's column and a bold weekday.
- ☀️ **Own sun position** (`sun_latitude`, `sun_longitude`, `sun_timezone`): sunrise, sunset, elevation and day/night are calculated in the card. Without `sun.sun` the Home Assistant home position is used.
- 🕒 **Last changed source** (`last_changed_source`): `changed`, `updated` or `reported`.
- 📝 **Description from an attribute** (`description_attribute`), up to three lines.
- 0️⃣ **Leading zero** in hours (`show_hour_leading_zero`).
- Editor: new fields in all languages (machine translation, feedback welcome). `extra_rows` and `extra_values` are YAML only.

## Fixes

- A forecast without any wind values no longer shows a row of dashes.
- The yellow tones of the comfort scale and of the Beaufort colours are darker and readable on light themes.

## Notes

- Tested: 63 unit and 176 browser tests, and a manual test in a Home Assistant frontend.
- Documentation of all new options with examples: [docs/options.md](docs/options.md#header-sun-and-text-options-new-in-120). Data sources and examples are still in [docs/data-sources.md](docs/data-sources.md) and [`examples/`](examples/).
- Ideas for several of these options came from other forks (see [docs/audit-w4mhi.md](docs/audit-w4mhi.md)); all code was written from scratch.

Installation and migration: see the [README](README.md). Feedback and bugs: [issues](https://github.com/Reluca/meteo-nexa-card/issues).
