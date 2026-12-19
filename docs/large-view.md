# Large view

The large view shows the weather card in a large dialog. It has **its own settings**, independent of the small card:
a longer period, more series, another layout, without changing the card in the dashboard.

<p align="center"><img src="../images/screenshots/large-view-light.png" alt="Large view with moon, air quality, comparison line and table" width="640"></p>

## Open and close

- **Expand icon** in the top right corner of the card (default).
- **Double click / double tap** on free areas of the card (chart, attributes). Off by default, because the main
  section and the icon row have their own tap actions. Enable with `trigger: [icon, double_tap]`.
- **Action** `expand` for `tap_action`, `hold_action` or `double_tap_action`.
- Close with the close button, `ESC` or a click next to the dialog. On phones the dialog fills the screen.
- A tap on the main section (more info) closes the large view first and then opens the more-info dialog of Home Assistant.

## Configuration

```yaml
type: custom:meteo-nexa-card
entity: weather.home
forecast:
  type: daily
  number_of_forecasts: 5
expanded:
  trigger: [icon]          # icon, double_tap
  forecast:
    type: hourly
    hours: 72
    show_wind_in_chart: true
    show_probability_line: true
  show_hints: true
```

`expanded` accepts **every option of the card** (including `forecast`, `units`, `hint_options`, actions and
alternate sensors) and the three control options `enabled`, `trigger` and `inherit`. `expanded: true` switches the
large view on with defaults.

## What the large view takes over

| Option | Behaviour |
|---|---|
| Not set in `expanded` | Follows the small card (`inherit: true`, default). |
| `inherit: false` | Starts from the defaults of the card. Only `entity` and `type` come from the small card. |
| `mode`, `forecast.chart_height`, `number_of_forecasts`, `hours`, `days`, `show_toggle` | **Never** taken from the small card, because size and period of the small card do not fit a large dialog. Defaults of the large view: `mode: detailed`, `chart_height: 320`, automatic number of forecasts (by width), daily/hourly switch visible. Set them in `expanded` to change them. |
| `entity` | Can be overridden in `expanded` (for example another weather entity). |

The `forecast`, `units` and `hint_options` blocks are merged option by option.

## How many days or hours can be shown

The card shows **at most what the weather entity delivers**. `forecast.days: 14` or `forecast.hours: 72` only limit
the display from above; they do not fetch more data. If the integration supplies 7 daily entries, you see 7 days.
Many providers deliver only 5 to 10 days (daily) or 24 to 48 hours (hourly).

To see what your entity delivers, run this in Developer tools, Actions (use `type: hourly` for hours) and count the
`datetime` entries in the response:

```yaml
action: weather.get_forecasts
target:
  entity_id: weather.home
data:
  type: daily
response_variable: forecast
```

For a longer period use a weather integration with a longer forecast (for example Open-Meteo) and set it in the
large view only: `expanded.entity: weather.other_provider`.

## Table, zoom and notice

In the large view the **forecast table** (`forecast.show_table`) and the **zoom buttons** (`forecast.zoom`) are on by
default; switch them off in `expanded.forecast` if you do not want them. The table lists the visible entries below
the chart; zoom narrows chart, icon rows, wind row and table together (at least 3 entries), the arrows move the
window, the last button shows everything again. If the source delivers less than `days` / `hours` ask for, a note
under the chart says so.

<p align="center"><img src="../images/screenshots/large-view-zoom-dark.png" alt="Large view, dark, zoomed" width="420">
<img src="../images/screenshots/limit-note-light.png" alt="Note when the source delivers fewer days" width="420"></p>

## Editor

The editor has the switch **Small card / Large view** above the settings. Under "Large view" all pages (Main,
Forecast, Chart, Hints, Actions, Units, Alternate entities) edit the `expanded` block. Fields show the value that
applies (own value, otherwise inherited). Changes never write into the small card. Emptying a field removes it from
`expanded`.

## Notes

- The dialog is shown outside the dashboard (top layer), so it works in every layout and above other cards.
- The large view loads its own forecast subscription while it is open; it is released when it is closed.
- Not covered by the browser tests: touch gestures on a real phone and the real Home Assistant more-info dialog.
