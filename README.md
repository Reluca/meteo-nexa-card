<p align="center"><img src="images/banner.png" alt="MeteoNexa" width="640"></p>

<h1 align="center">MeteoNexa Card</h1>

<p align="center">A modern and customizable weather visualization card for Home Assistant.<br>
Interactive charts, compact layout for phones, hints and weather warnings.</p>

<p align="center"><img src="images/screenshots/daily-light.png" alt="Daily forecast, light" width="360">
<img src="images/screenshots/hourly-comfort-dark.png" alt="Hourly forecast with hints, dark" width="360"></p>

## Where this card comes from

MeteoNexa Card is the continuation of **[weather-chart-card](https://github.com/mlamberts78/weather-chart-card)** by
Marc Lamberts (mlamberts78), which is no longer maintained. It builds on the maintained compatibility fork
[VAdamec/weather-chart-card](https://github.com/VAdamec/weather-chart-card) v2.5.0 and is **not a GitHub fork** but an
independent project under the same MIT licence. The original copyright notices are kept in [LICENSE](LICENSE).

**Thank you, Marc Lamberts, for the great foundation.** We hope to develop the card further in the spirit of your
work. Thanks also to Vaclav Adamec for the compatibility work.

## Feedback is welcome, and quickly

The card is young and I am happy to take feedback in the short term: bugs, ideas, screenshots of odd behaviour, or
simply "works for me with provider X". Please open an [issue](https://github.com/Reluca/meteo-nexa-card/issues).
Please do not post personal data (addresses, tokens) in issues.

## New in 1.2.0

Everything is optional; existing configurations keep working unchanged. Full list: [options](docs/options.md#header-sun-and-text-options-new-in-120).

| | |
|---|---|
| 🧭 **Classic header** | `header_layout: classic`: icon, temperature and clock, day and date in one compact line. |
| ➕ **Extra values** | `extra_values`: additional entities or attributes in the header. |
| 📊 **Extra rows** | `forecast.extra_rows`: one value per day under the daily forecast, from a list attribute of any entity (for example sunshine hours). |
| 📅 **Highlight today** | `forecast.highlight_today`: soft band behind today's column and a bold weekday. |
| ☀️ **Own sun position** | `sun_latitude`, `sun_longitude`, `sun_timezone`: sunrise and sunset calculated in the card, also without `sun.sun`. |
| 🕒 **Last changed source** | `last_changed_source`: condition changed, any attribute changed or last reported. |
| 📝 **Description from an attribute** | `description_attribute` (up to three lines). |
| 0️⃣ **Leading zero** | `show_hour_leading_zero`: `09:05` or `9:05`. |

Also: no row of dashes when a service delivers no wind values, and darker yellow tones for light themes.

| Classic header, extra values | Extra rows and today highlighted (dark) |
|---|---|
| <img src="images/screenshots/classic-header-light.png" width="320"> | <img src="images/screenshots/extra-rows-dark.png" width="320"> |

## New in 1.1.0

<p align="center"><img src="images/screenshots/large-view-light.png" alt="Large view" width="560"></p>

| | |
|---|---|
| 🔍 **Large view** | Expand icon opens a large dialog with **its own, fully independent settings** ([details](docs/large-view.md)). |
| 🌙 **Moon phase** | Phase, illumination, next full and new moon, calculated in the card, no integration needed. |
| 🍃 **Air quality and pollen** | Chip with level and colour (EAQI or US AQI), details for fine dust, gases and pollen. |
| 📈 **Comparison line** | Temperature of a second weather source as dashed line, with the difference in the tooltip. |
| 📋 **Forecast table and zoom** | Table of all values below the chart and zoom buttons (on by default in the large view). |
| 🌡️ **Measured against forecast** | Your own outdoor sensor against the forecast for now, with the deviation. |
| ℹ️ **Note on short forecasts** | A line under the chart when the source delivers fewer days or hours than configured. |
| 📖 **Data source guide** | Step-by-step instructions and ready-to-use YAML for extra weather sensors, air quality and pollen (Open-Meteo, free, no API key): [docs/data-sources.md](docs/data-sources.md) and [`examples/`](examples/). |

| Moon, air quality, comparison | Dark, zoomed large view | Note on short forecasts |
|---|---|---|
| <img src="images/screenshots/moon-air-light.png" width="260"> | <img src="images/screenshots/large-view-zoom-dark.png" width="300"> | <img src="images/screenshots/limit-note-light.png" width="300"> |

Full list: [changelog](CHANGELOG.md).

## What was new in 1.0.0 compared with weather-chart-card

- **Modes**: `detailed`, `compact` or `auto` by card width ([details](docs/modes.md)); responsive sizes.
- **Interactive chart**: crosshair and tooltip with temperature, rain, wind, gusts, humidity and condition, "now" line,
  optional night shading.
- **Daily/hourly toggle** (chips next to the hints) at runtime and optional automatic rotation; limits by `hours` / `days` (the card never shows more than the weather entity delivers, see [large view](docs/large-view.md#how-many-days-or-hours-can-be-shown)).
- **More chart options**: comfort colours, dashed lines, high/low range fill, probability line, wind lines.
- **Wind**: compass names, gusts, Beaufort colouring, all speed units (km/h, m/s, mph, Bft).
- **Hints**: "Rain starts around 18:00", temperature drop, strong gusts, sunset (computed from the hourly forecast).
- **Warnings**: banners for weather warnings (for example DWD) with level colour and end time.
- **Moon phase** (calculated, no integration needed), **air quality** chip with fine dust, gases and pollen, and a
  **comparison line** from a second weather source ([options](docs/options.md), [data sources](docs/data-sources.md)).
- **Large view extras**: forecast table, zoom buttons, a note when the source delivers fewer days or hours than
  asked for, and the deviation of your own measured temperature from the forecast.
- **Actions**: tap, hold and double tap (more-info, navigate, url, toggle, service call, open large view).
- **Large view**: an expand icon opens a large dialog with its own, fully independent settings (longer period, more
  series, other layout) without touching the small card ([details](docs/large-view.md)).
- **Fixes**: server time zone for weekday names and hours, wrong compass names (WNW/NNW), dense 24 to 48 hour charts,
  see the [audit](docs/audit-w4mhi.md) and the [changelog](CHANGELOG.md).
- All options of the original card still work. The complete list is in [docs/options.md](docs/options.md).

| Compact on a phone (auto) | Warnings and hints | 48 hours |
|---|---|---|
| <img src="images/screenshots/mobile-auto-light.png" width="200"> | <img src="images/screenshots/warnings-hints-light.png" width="260"> | <img src="images/screenshots/hours48-light.png" width="260"> |

## Credits and licences

- **weather-chart-card** by Marc Lamberts (MIT) and the compatibility fork by Vaclav Adamec (MIT), the base of this card.
- **Animated icons:** style 1 are the [Meteocons](https://github.com/basmilius/meteocons) by Bas Milius (MIT); style 2 are the [free animated SVG weather icons](https://www.amcharts.com/free-animated-svg-weather-icons/) by amCharts (CC BY 4.0).
- Chart.js, chartjs-plugin-datalabels and Lit. Details in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).

## Installation

### HACS (custom repository)

1. HACS, three-dot menu, **Custom repositories**.
2. Repository `https://github.com/Reluca/meteo-nexa-card`, type **Dashboard** (Lovelace), add.
3. Install **MeteoNexa Card** and reload the browser.

HACS adds the resource automatically. Manually: copy `meteo-nexa-card.js` from the release to
`/config/www/community/meteo-nexa-card/` and add the resource `/local/community/meteo-nexa-card/meteo-nexa-card.js`
(type JavaScript module).

> Until the first public release the repository may be private; then use the manual way.
> With a manual resource, raise the version suffix after every update (`...meteo-nexa-card.js?v=3`), otherwise the browser keeps showing the old file.

### Minimal configuration

```yaml
type: custom:meteo-nexa-card
entity: weather.home
```

### Example with the new features

```yaml
type: custom:meteo-nexa-card
entity: weather.home
mode: auto
show_hints: true
warning_entities:
  - sensor.dwd_warnings
forecast:
  type: hourly
  show_toggle: true
  hours: 24
  temperature_colors: comfort
  show_wind_gust: true
tap_action:
  action: more-info
```

## Data sources and examples

Which weather integration to use, how to get feels like, dew point, gusts, UV index, pressure and humidity as
sensors, and how to get **air quality and pollen** (Open-Meteo, free, no API key) is described step by step in
[docs/data-sources.md](docs/data-sources.md). Ready-to-use YAML files are in [`examples/`](examples/).

## Migrating from weather-chart-card

The card type and element names changed, so both cards can run side by side:

- `type: custom:weather-chart-card` becomes `type: custom:meteo-nexa-card`.
- All options stay the same; the new ones are optional and off or neutral by default.
- Add the resource of the new card; remove the old one when you no longer need it.

## Build and test

Node.js 22.13+ required: `npm ci`, `npx playwright install chromium`, `npm test`
(lint, build, unit tests, browser tests). The settings are checked one by one in `tests/options-matrix.spec.js`; the manual checklist is in [docs/test-checklist.md](docs/test-checklist.md). Output: `dist/meteo-nexa-card.js`.
More: [compatibility notes](docs/compatibility.md), [validation report](docs/validation-2026-12-18.md),
[third-party licences](THIRD_PARTY_LICENSES.md), [release checklist](docs/release-checklist.md).

#### Configuration variables:

##### Card options

| Name                  | Type    | Default                  | Description                                                                                        |
| ----------------------| ------- | -------------------------|--------------------------------------------------------------------------------------------------- |
| type                  | string  | **Required**             | Should be `custom:meteo-nexa-card`.                                                                |
| entity                | string  | **Required**             | An entity_id with the `weather` domain.                                                            |
| temp                  | string  | none                     | An entity_id for a custom temperature sensor.                                                      |
| press                 | string  | none                     | An entity_id for a custom pressure sensor.                                                         |
| humid                 | string  | none                     | An entity_id for a custom humidity sensor.                                                         |
| uv                    | string  | none                     | An entity_id for a custom UV index sensor.                                                         |
| winddir               | string  | none                     | An entity_id for a custom wind bearing sensor. Sensor should have value in degrees                 |
| windspeed             | string  | none                     | An entity_id for a custom wind speed sensor.                                                       |
| feels_like            | string  | none                     | An entity_id for a custom feels like temperature sensor.                                           |
| dew_point             | string  | none                     | An entity_id for a custom dew point sensor.                                                        |
| wind_gust_speed       | string  | none                     | An entity_id for a custom wind gust speed sensor.                                                  |
| visibility            | string  | none                     | An entity_id for a custom visibility sensor.                                                       |
| description           | string  | none                     | An entity_id for a custom weather description sensor.                                              |
| title                 | string  | none                     | Card title.                                                                                        |
| show_main             | boolean | true                     | Show or hide a section with current weather condition and temperature.                             |
| show_temperature      | boolean | true                     | Show or hide the current temperature.                                                              |
| show_current_condition| boolean | true                     | Show or hide the current weather condition.                                                        |
| show_attributes       | boolean | true                     | Show or hide a section with attributes such as pressure, humidity, wind direction and speed, etc.  |
| show_sun              | boolean | true                     | Show or hide the sunset information                                                                |
| show_time             | boolean | false                    | Show or hide the current time on the card.                                                         |
| show_time_seconds     | boolean | false                    | Show or hide seconds for the current time on the card.                                             |
| show_day              | boolean | false                    | Show or hide the current day on the card. (Only visible when show_time is true.)                   |
| show_date             | boolean | false                    | Show or hide the current date the card. (Only visible when show_time is true.)                     |
| show_humidity         | boolean | true                     | Show or hide humidity on the card.                                                                 |
| show_pressure         | boolean | true                     | Show or hide pressure on the card.                                                                 |
| show_wind_direction   | boolean | true                     | Show or hide wind_direction on the card.                                                           |
| show_wind_speed       | boolean | true                     | Show or hide wind_speed on the card.                                                               |
| show_feels_like       | boolean | false                    | Show or hide feels like temperature on the card.                                                   |
| show_dew_point        | boolean | false                    | Show or hide dew point on the card.                                                                |
| show_wind_gust_speed  | boolean | false                    | Show or hide wind gust speed on the card.                                                          |
| show_visibility       | boolean | false                    | Show or hide visibility on the card.                                                               |
| show_description      | boolean | false                    | Show or hide the weather description on the card.                                                  |
| show_last_changed     | boolean | false                    | Show or hide when last data changed on the card.                                                   |
| use_12hour_format     | boolean | false                    | Display time in 12-hour format (AM/PM) instead of 24-hour format.                                  |
| icons                 | string  | none                     | Path to the location of custom icons in svg format, for example `/local/weather-icons/`.           |
| animated_icons        | boolean | false                    | Enable the use of animated icons                                                                   |
| icon_style            | string  | 'style1'                 | Options are 'style1' and'style2' for different set of animated icons.                              |
| icons_size            | number  | 25                       | The size of the animated or custom icons in pixels.                                                |
| current_temp_size     | number  | 28                       | The size of the current temperature in pixels.                                                     |
| time_size             | number  | 26                       | The size of the current time in pixels.                                                            |
| day_date_size         | number  | 15                       | The size of the current day and date in pixels.                                                    |
| forecast              | object  | none                     | See [forecast options](#forecast-options) for available options.                                   |
| units                 | object  | none                     | See [units of measurement](#units-of-measurement) for available options.                           |
| locale                | string  | none                     | See [Supported languages](#Supported-languages) for available languages                            |
| autoscroll            | boolean | false                    | Update the chart each hour, hiding prior forecast datapoints                                       |

##### Forecast options

| Name                 | Type    | Default                  | Description                                                                                        |
| -------------------- | ------- | -------------------------|--------------------------------------------------------------------------------------------------- |
| precipitation_type   | string  | rainfall                 | Show precipitation in 'rainfall' or 'probability'.                                                 |
| show_probability     | boolean | false                    | Also show probability value when precipitation_type = rainfall. (Only when available)              |
| labels_font_size     | number  | 11                       | Font size for temperature and precipitation labels.                                                |
| precip_bar_size      | number  | 100                      | Adjusts the thickness of precipitation bars (1-100).                                               |
| temperature1_color   | string  | rgba(255, 152, 0, 1.0)   | Temperature first line chart color.                                                                |
| temperature2_color   | string  | rgba(68, 115, 158, 1.0)  | Temperature second line chart color.                                                               |
| precipitation_color  | string  | rgba(132, 209, 253, 1.0) | Precipitation bar chart color.                                                                     |
| chart_datetime_color | string  | primary-text-color       | Chart day or hour color                                                                            |
| chart_text_color     | string  | none                     | Chart text color                                                                                   |
| chart_height         | number  | 180                      | Adjust the forecast chart height                                                                   |
| condition_icons      | boolean | true                     | Show or hide forecast condition icons.                                                             |
| show_wind_forecast   | boolean | true                     | Show or hide wind forecast on the card.                                                            |
| round_temp           | boolean | false                    | Option for rounding the forecast temperatures                                                      |
| style                | string  | style1                   | Change chart style, options: 'style1' or 'style2'                                                  |
| type                 | string  | daily                    | Show daily or hourly forecast if available, options: 'daily' or 'hourly'                           |
| number_of_forecasts  | number  | 0                        | Overrides the number of forecasts to display. Set to "0" for automatic mode.                       |
| disable_animation    | boolean | false                    | Disable the chart animation.                                                                       |

##### Units of measurement

| Name                 | Type    | Default                  | Description                                                                                        |
| -------------------- | ------- | -------------------------|--------------------------------------------------------------------------------------------------- |
| pressure             | string  | none                     | Convert to 'hPa' or 'mmHg' or 'inHg'                                                               |
| speed                | string  | none                     | Convert to 'km/h' or 'm/s' or 'Bft' or 'mph'                                                       |

###### What custom icons can I use?
Icons should be in svg format. Icons should have names as shown [here](https://github.com/mlamberts78/weather-chart-card/blob/master/src/const.js#L24). Example:

#### Example usage:
###### Card with current time, date and day
```yaml
type: custom:meteo-nexa-card
entity: weather.weather_home
show_time: true
show_day: true
show_date: true
animated_icons: true
icon_style: style1

```
###### Style2 chart
```yaml
type: custom:meteo-nexa-card
entity: weather.my_home
forecast:
  style: style2
```
###### Chart only
```yaml
type: custom:meteo-nexa-card
entity: weather.my_home
show_main: false
show_attributes: false
forecast:
  condition_icons: false
  show_wind_forecast: false
```

###### Custom units
```yaml
type: custom:meteo-nexa-card
entity: weather.my_home
units:
  pressure: mmHg
  speed: m/s
```

###### Supported languages:
| Language         | Locale  |
| ---------------- | ------- |
| Bulgarian        | bg      |
| Catalan          | ca      |
| Czech            | cs      |
| Danish           | da      |
| Dutch            | nl      |
| English          | en      |
| Finnish          | fi      |
| French           | fr      |
| German           | de      |
| Greek            | el      |
| Hungarian        | hu      |
| Italian          | it      |
| Lithuanian       | lt      |
| Norwegian        | no      |
| Polish           | pl      |
| Portuguese       | pt      |
| Romanian         | ro      |
| Russian          | ru      |
| Slovak           | sk      |
| Spanish          | es      |
| Swedish          | sv      |
| Ukrainian        | uk      |
| 한국어           | ko      |
