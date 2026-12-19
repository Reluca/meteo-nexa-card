# Data sources: weather values and air quality

The card shows what your Home Assistant provides. This page describes a setup with **Open-Meteo**: free, no account,
no API key, worldwide. It gives you the forecast and, as extra sensors, values that many weather entities do not have
(feels like, dew point, gusts, UV index, pressure, humidity) and the air quality.

Ready-to-use files: [`examples/open-meteo-weather.yaml`](../examples/open-meteo-weather.yaml) and
[`examples/open-meteo-air-quality.yaml`](../examples/open-meteo-air-quality.yaml). They contain no personal data;
the location is taken from your Home Assistant zone `home`.

## 1. The weather entity (forecast)

1. Settings, Devices and services, **Add integration**, search **Open-Meteo**.
2. Choose the location (zone) and finish. You get a `weather.*` entity.
3. Use it as `entity:` of the card.

The Home Assistant integration provides the forecast, the temperature, the wind speed and the wind bearing.
It does **not** provide feels like, dew point, gusts, UV index, pressure or humidity as attributes.
It also supplies a limited number of days (7 daily entries in the author's setup).
The card never shows more than the entity delivers, see [large view](large-view.md#how-many-days-or-hours-can-be-shown).

Other weather integrations (Met.no, OpenWeatherMap, Pirate Weather, DWD, ...) work as well; the extra sensors below are
then only needed for values your integration lacks.

## 2. Extra weather values as REST sensors

1. Create the folder `rest_integrations` in `/config` (next to `configuration.yaml`).
2. Copy [`examples/open-meteo-weather.yaml`](../examples/open-meteo-weather.yaml) into it.
3. Add this line **once** to `configuration.yaml` (skip it if it already exists):
   ```yaml
   rest: !include_dir_merge_list rest_integrations/
   ```
4. Check the configuration (Developer tools, YAML, **Check configuration**) and restart Home Assistant.
5. Open Developer tools, States, filter `weather_`. The sensors below must have values.

| Sensor | Entity ID | Card option |
|---|---|---|
| Feels like | `sensor.weather_feels_like` | `feels_like` |
| Dew point | `sensor.weather_dew_point` | `dew_point` |
| Wind gust | `sensor.weather_wind_gust` | `wind_gust_speed` |
| Pressure | `sensor.weather_pressure` | `press` |
| Humidity | `sensor.weather_humidity` | `humid` |
| UV index | `sensor.weather_uv_index` | `uv` |
| Cloud cover, solar radiation, precipitation rate | `sensor.weather_cloud_cover`, `sensor.weather_solar_radiation`, `sensor.weather_precipitation_rate` | for your own cards and automations |

Connect them to the card:

```yaml
type: custom:meteo-nexa-card
entity: weather.home
feels_like: sensor.weather_feels_like
dew_point: sensor.weather_dew_point
wind_gust_speed: sensor.weather_wind_gust
press: sensor.weather_pressure
humid: sensor.weather_humidity
uv: sensor.weather_uv_index
show_feels_like: true
show_dew_point: true
show_wind_gust_speed: true
```

The entity IDs follow the sensor names in the file. If you rename a sensor, the entity ID changes with it.

## 3. Air quality and pollen

1. Copy [`examples/open-meteo-air-quality.yaml`](../examples/open-meteo-air-quality.yaml) into the same folder
   `rest_integrations`. The line in `configuration.yaml` from step 2 is enough, it reads the whole folder.
2. Check the configuration and restart (or reload the REST integration).
3. Developer tools, States, filter `air_quality_` and `pollen_`.

| Sensor | Entity ID | Meaning |
|---|---|---|
| EU AQI | `sensor.air_quality_eu_aqi` | European Air Quality Index. 0-20 good, 20-40 fair, 40-60 moderate, 60-80 poor, 80-100 very poor, above 100 extremely poor. |
| US AQI | `sensor.air_quality_us_aqi` | US index (0-500). |
| Fine dust, gases | `sensor.air_quality_pm2_5`, `sensor.air_quality_pm10`, `sensor.air_quality_ozone`, `sensor.air_quality_no2`, `sensor.air_quality_so2` | µg/m³ |
| Pollen | `sensor.pollen_alder`, `_birch`, `_grass`, `_mugwort`, `_ragweed` | grains/m³, Europe only, only in the season (0 outside) |

Show them in the card:

```yaml
type: custom:meteo-nexa-card
entity: weather.home
air_quality: sensor.air_quality_eu_aqi     # chip with level and colour
pm25: sensor.air_quality_pm2_5
pm10: sensor.air_quality_pm10
ozone: sensor.air_quality_ozone
no2: sensor.air_quality_no2
so2: sensor.air_quality_so2
pollen:
  - sensor.pollen_birch
  - sensor.pollen_grass
show_air_quality_details: true             # fine dust, gases and pollen next to the chip
# aqi_scale: us                            # for sensor.air_quality_us_aqi
```

The chip is always shown; the details only with `show_air_quality_details: true` (default in the large view).
With an `air_quality.*` entity of another integration, `air_quality: air_quality.xyz` alone is enough, the fine dust
values are read from its attributes.

## 4. Moon phase and comparison source

- **Moon phase** needs no sensor: `show_moon: true` calculates it in the card (accuracy: phase names within a day,
  new and full moon times within minutes). With the Home Assistant Moon integration you can use its sensor:
  `moon: sensor.moon`.
- **Comparison source:** add a second weather integration (for example Met.no) and set
  `forecast.compare_entity: weather.other`. Useful in the large view:
  ```yaml
  expanded:
    forecast:
      compare_entity: weather.other
  ```

- **Measured against forecast:** `measured_temperature: sensor.outdoor_temperature` (your own outdoor sensor) shows a chip
  with the measured value, the forecast value for now and the deviation.

## 5. Troubleshooting

| Problem | Cause and fix |
|---|---|
| Sensors show `unknown` right after a restart | The first request ran before the zone `home` was ready, the API answered with an error. Run **Developer tools, Actions**: `homeassistant.update_entity` with `data: {entity_id: sensor.air_quality_eu_aqi}`, or wait for the next interval (the examples use 5 and 10 minutes for this reason). |
| The action `update_entity` complains about the field `entity_id` | Put it under `data:`, not under `target:`. |
| Sensors do not exist at all | The line `rest: !include_dir_merge_list rest_integrations/` is missing, the folder name is wrong, or the configuration check reported an error. Check the log (Settings, System, Logs) for `rest`. |
| Test the interface in a browser | In Developer tools, Template, render `{{ "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=" ~ state_attr('zone.home','latitude') ~ "&longitude=" ~ state_attr('zone.home','longitude') ~ "&current=european_aqi,pm2_5,pm10&timezone=auto" }}` and open the result. JSON with `"current":{...}` means the interface works. Do not share this address, it contains your location. |
| Many sensors in a restricted network | Pi-hole or a firewall can block `api.open-meteo.com` or `air-quality-api.open-meteo.com`. Allow both names. |
| Only 7 forecast days | The integration delivers 7 days, see above. |

Open-Meteo is free for non-commercial use with generous limits (at the time of writing 10,000 requests per day). The
examples use about 450 requests per day. Check their terms at open-meteo.com before using it commercially.
