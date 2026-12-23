# Options

All options of `custom:meteo-nexa-card`. Everything can be set in YAML; the visual editor covers almost all of it
(pages: General, Main, Forecast, Chart, Hints and warnings, Actions, Units). The column **Editor** says where an
option can be set. Options of the original card are unchanged.

## Card options (new in MeteoNexa Card)

| Name | Type | Default | Editor | Description |
|---|---|---|---|---|
| `mode` | `detailed` / `compact` / `auto` | `detailed` | yes | Layout. See [modes](modes.md). |
| `compact_width` | number | `400` | yes | Card width in px below which `mode: auto` switches to compact. |
| `accent_color` | string | `#00dcc8` | yes | Accent colour (now marker, active toggle chip). |
| `show_hints` | boolean | `false` | yes | Automatic hints (rain, snow, temperature, gusts, sun) from the hourly forecast. |
| `hint_options` | object | none | yes | `temperature_drop` (default 4 °, within 3 h), `gust_kmh` (default 50), `rain_lookahead_hours` (default 24). |
| `warning_entities` | list of entity ids | none | yes | Entities that provide warnings (for example DWD). Shown as banners. |
| `warnings_max` | number | `3` | yes | Maximum number of banners (compact: 1 plus a counter). |
| `show_uv` | boolean | `true` | yes | Show the UV index (only if the weather entity or the `uv` sensor provides it; hidden in compact mode). |
| `show_sun_elevation` | boolean | `false` | yes | Show the sun elevation in the sun row. |
| `tap_action`, `hold_action`, `double_tap_action` | action object | tap: `more-info` | yes | Actions of the main block. `action`: `more-info`, `navigate`, `url`, `toggle`, `perform-action` (`call-service` also accepted), `none`. |

## Forecast options (new in MeteoNexa Card)

| Name | Type | Default | Editor | Description |
|---|---|---|---|---|
| `forecast.show_toggle` | boolean | `false` | yes | Show chips to switch between daily and hourly at runtime (only if the entity supports both). |
| `forecast.auto_rotate_seconds` | number | `0` | yes | Alternate daily/hourly automatically every n seconds (0 = off). |
| `forecast.hours` | number | `0` | yes | Hourly: show only the next n hours (0 = automatic by width). |
| `forecast.days` | number | `0` | yes | Daily: show only the next n days. |
| `forecast.interactive` | boolean | `true` | yes | Crosshair and tooltip (temperature, rain, wind, gusts, humidity, condition) when hovering or touching the chart. |
| `forecast.show_now_marker` | boolean | `true` | yes | "Now" line in the hourly chart. |
| `forecast.night_shading` | boolean | `false` | yes | Shade the night hours (needs `sun.sun`). |
| `forecast.temperature_colors` | `comfort` | none | yes | Colour the temperature line by comfort scale (also in °F). |
| `forecast.temperature_line` | `dashed` | solid | yes | Dashed temperature lines. |
| `forecast.fill_temperature_range` | boolean | `false` | yes | Fill the area between high and low temperature (daily). |
| `forecast.show_probability_line` | boolean | `false` | yes | Precipitation probability as a line. |
| `forecast.show_wind_in_chart` | boolean | `false` | yes | Wind speed (and gusts) as lines in the chart. |
| `forecast.show_wind_gust` | boolean | `false` | yes | Gust values in the wind row. |
| `forecast.show_wind_direction_label` | boolean | `false` | yes | Compass names (N, NNE, ...) under the wind arrows. |
| `forecast.wind_warning` | boolean | `false` | yes | Colour wind speed by Beaufort scale. |
| `forecast.compact_precipitation_labels` | boolean | auto | yes | Short precipitation labels; automatic with more than 12 slots. |

## Moon, air quality and comparison (new in MeteoNexa Card)

| Name | Type | Default | Editor | Description |
|---|---|---|---|---|
| `show_moon` | boolean | `false` | yes | Moon phase (icon, name, illumination in %) in the sun column. Calculated in the card from the date, no integration needed. Hidden in compact mode. |
| `show_moon_events` | boolean | `false` (large view: `true`) | yes | Date of the next full moon and the next new moon below the phase. |
| `moon` | entity | – | yes | Optional sensor of the Home Assistant Moon integration; its phase replaces the calculated one. |
| `air_quality` | entity | – | yes | `air_quality.*` entity (state = index, attributes = fine dust and gases) or a sensor with the AQI. Shows a chip with level and colour. Tap opens more info. |
| `aqi_scale` | `eu` / `us` | `eu` | yes | Scale of the index: European EAQI (0-20 good, 20-40 fair, 40-60 moderate, 60-80 poor, 80-100 very poor, above 100 extremely poor) or US AQI (0-50 good, up to 100 moderate, 150 sensitive groups, 200 unhealthy, 300 very unhealthy, above hazardous). |
| `pm25`, `pm10`, `ozone`, `no2`, `so2` | entity | – | yes | Sensors for the details. They override the attributes of the `air_quality` entity. |
| `pollen` | list of entities | – | yes | Pollen sensors, listed with their friendly name and unit. |
| `show_air_quality_details` | boolean | `false` (large view: `true`) | yes | Show fine dust, gases and pollen next to the chip (hidden in compact mode). |
| `forecast.compare_entity` | weather entity | – | yes | Second weather source. Its temperature appears as dashed lines (high and low for daily, temperature for hourly) with a legend and a "Difference" line in the tooltip. |
| `forecast.compare_color` | colour | `rgba(171, 130, 255, 1.0)` | no | Colour of the comparison lines. |

| `measured_temperature` | entity | – | yes | Own outdoor temperature sensor. A chip shows measured value, forecast value for now and the deviation (for example `+1.2°`). The forecast value is the hourly entry closest to now (at most 90 minutes away); °C and °F are converted. Tap opens more info. |
| `forecast.show_table` | boolean | `false` (large view: `true`) | yes | Scrollable table of the visible entries below the chart: time, condition, temperature (high / low), precipitation, probability, wind, humidity. Columns appear only when the source delivers the values. |
| `forecast.zoom` | boolean | `false` (large view: `true`) | yes | Buttons to zoom in and out, move earlier or later and show all. The zoom applies to chart, icon rows, wind row and table together and is reset when you switch between daily and hourly. |

A note under the chart ("The source delivers only 7 days") appears automatically when `forecast.days`, `forecast.hours`
or `forecast.number_of_forecasts` ask for more entries than the weather entity delivers.

The comparison uses the same units as the main source. Days are matched by calendar day, hours by hour. If the second
source is unavailable or has no forecast of the current type, a notice appears instead of the lines. Where to get air
quality sensors: [data sources](data-sources.md).

## Large view (new in MeteoNexa Card)

| Name | Type | Default | Editor | Description |
|---|---|---|---|---|
| `expanded` | object / `true` | off | yes | Switches the large view on. Every card option can be set inside this block. See [large view](large-view.md). |
| `expanded.trigger` | list | `[icon]` | yes | How it opens: `icon` (expand icon top right) and/or `double_tap` (double click on free areas). |
| `expanded.inherit` | boolean | `true` | yes | `false`: the large view starts from defaults instead of taking over unset options of the small card. |
| `expanded.enabled` | boolean | `true` | no | `false` switches the large view off without deleting the block. |
| `tap_action` / `hold_action` / `double_tap_action` | `action: expand` | – | yes | Opens the large view from the main section or the icon row. |

## Original options

All options of weather-chart-card 2.4.11 / 2.5.0 keep their names and defaults: `entity`, `temp`, `press`, `humid`,
`uv`, `winddir`, `windspeed`, `feels_like`, `dew_point`, `wind_gust_speed`, `visibility`, `description`, `title`,
`show_*` (main, temperature, current_condition, attributes, sun, time, time_seconds, day, date, humidity, pressure,
wind_direction, wind_speed, feels_like, dew_point, wind_gust_speed, visibility, description, last_changed),
`use_12hour_format`, `icons`, `animated_icons`, `icon_style`, `icons_size`, `current_temp_size`, `time_size`,
`day_date_size`, `locale`, `autoscroll`, `units.pressure`, `units.speed` and the forecast options `precipitation_type`,
`show_probability`, `labels_font_size`, `precip_bar_size`, `temperature1_color`, `temperature2_color`,
`precipitation_color`, `chart_datetime_color`, `chart_text_color`, `chart_height`, `condition_icons`,
`show_wind_forecast`, `round_temp`, `style`, `type`, `number_of_forecasts`, `disable_animation`. See the README for
the descriptions.

## Behaviour worth knowing

- Where to get feels like, dew point, gusts, UV, pressure, humidity and air quality as sensors: [data sources](data-sources.md) with ready-to-use YAML.

- `forecast.days`, `forecast.hours` and `number_of_forecasts` only limit the display. The card never shows more than the weather entity delivers (for example 7 days if the integration supplies 7). Check the delivered count with the action `weather.get_forecasts`, see [large view](large-view.md#how-many-days-or-hours-can-be-shown).

- Explicit options always win over the defaults of compact mode (for example `show_wind_forecast: true`).
- The new texts are translated into all 23 supported languages. The translations are machine-made and not reviewed by native speakers; corrections are welcome as issues.
- The date under the clock (`show_date`) is always shown as DD.MM.YYYY and centred under the time.
- The visual editor follows the Home Assistant language (not the `locale` option of the card).
- The browser console shows `MeteoNexa Card <version>` when the card file is loaded (check the version in use).
- If the Home Assistant profile uses the server time zone, the card uses it for weekday names and hours.

## Header, sun and text options (new in 1.2.0)

| Name | Type | Default | Editor | Description |
|---|---|---|---|---|
| `header_layout` | `default` / `classic` | `default` | yes | `classic`: compact header with the icon on the left, temperature next to it and the clock, day and date at the right in the same line (no free space between them). |
| `extra_values` | list | none | no (YAML) | Additional values in the header, shown as small items below the main block. Each entry is an entity id or an object with `entity`, optional `attribute`, `name`, `icon`, `unit`, `decimals`. Without `attribute` the state is shown with the unit of the entity. Missing values show "—". Tap opens more info. |
| `last_changed_source` | `changed` / `updated` / `reported` | `changed` | yes | Which timestamp the "last changed" line (`show_last_changed`) uses: the weather condition changed (`last_changed`), any attribute changed (`last_updated`) or Home Assistant last received a value (`last_reported`; falls back to `last_updated` where Home Assistant does not provide it). |
| `sun_latitude`, `sun_longitude` | number | Home Assistant | yes | Own position for sunrise, sunset, sun elevation, day/night icons, night shading and the sun hints. Set both together (latitude -90 to 90, longitude -180 to 180). Without them the `sun.sun` entity is used. If `sun.sun` does not exist, the position of your Home Assistant home is used and the times are calculated in the card (accuracy about one minute). |
| `sun_timezone` | string | time zone of the card | yes | Time zone for the displayed sunrise and sunset, for example `Europe/Berlin`. Invalid names are ignored. |
| `show_hour_leading_zero` | boolean | language default | yes | `true`: `09:05`, `false`: `9:05`. Applies to the clock, the sun times, the chart labels and hints. |
| `description_attribute` | string | none | yes | Read the description (`show_description`) from this attribute, for example `content`, of the `description` entity or of the weather entity. The text wraps and stops after three lines. |

`forecast.show_toggle` (default off) is the equivalent of the `show_forecast_toggle` option of other forks of the card.

## Daily forecast extras (new in 1.2.0)

| Name | Type | Default | Editor | Description |
|---|---|---|---|---|
| `forecast.highlight_today` | boolean | `false` | yes | Soft band behind today's column and a bold weekday label (daily forecast only). |
| `forecast.highlight_today_color` | colour | `rgba(127, 127, 127, 0.12)` | no | Colour of that band. |
| `forecast.extra_rows` | list | none | no (YAML) | Additional rows with one value per day under the forecast (daily only, hidden in the hourly view). Each entry reads a list attribute of any entity. |

Entries of `forecast.extra_rows`:

| Key | Default | Description |
|---|---|---|
| `entity` | required | Entity with the list attribute. |
| `attribute` | – | Name of the list attribute. |
| `date_key` | `date` | Key of the date inside each list item (`YYYY-MM-DD` or a timestamp). |
| `value_key` | `value` | Key of the value inside each list item. |
| `unit` | – | Unit shown after the value. |
| `decimals` | automatic | Number of decimals, a whole number from 0 to 6. Anything else is ignored. |
| `icon`, `icon_color` | – | Icon in front of each value and its colour. |
| `name` | – | Tooltip of the row. |

Values are matched to the forecast days by calendar date. A day without a value stays empty, so the row stays aligned with the columns above.

```yaml
type: custom:meteo-nexa-card
entity: weather.home
header_layout: classic
extra_values:
  - sensor.outdoor_temperature
  - entity: sensor.solar_forecast
    attribute: power
    name: Solar
    icon: mdi:solar-power
    unit: W
forecast:
  type: daily
  highlight_today: true
  extra_rows:
    - entity: sensor.sunshine_forecast
      attribute: days            # [{date: "2026-12-22", hours: 6}, ...]
      value_key: hours
      unit: h
      icon: mdi:weather-sunny
```

## Behaviour notes (1.2.0)

- A forecast that contains no wind values at all (some services, for example Environment Canada) shows no wind row instead of a row of dashes. Missing precipitation values show no bars.
- The chart is redrawn when the forecast changes, so the temperature axis always fits the new values.
- The yellow tones of the comfort scale and of the Beaufort colours were darkened so they stay readable on light themes.
