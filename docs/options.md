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

- Explicit options always win over the defaults of compact mode (for example `show_wind_forecast: true`).
- The new texts are translated into all 23 supported languages. The translations are machine-made and not reviewed by native speakers; corrections are welcome as issues.
- The date under the clock (`show_date`) is always shown as DD.MM.YYYY and centred under the time.
- The visual editor follows the Home Assistant language (not the `locale` option of the card).
- The browser console shows `MeteoNexa Card <version>` when the card file is loaded (check the version in use).
- If the Home Assistant profile uses the server time zone, the card uses it for weekday names and hours.
