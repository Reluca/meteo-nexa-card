# Display modes (decision T-168)

The card offers three layouts, selected with `mode`:

| Mode | Behaviour |
|---|---|
| `detailed` (default) | Full card as before. |
| `compact` | Small card for narrow places and phones: larger touch targets, fewer attributes (pressure, dew point, visibility, direction, UV and gusts are hidden), shorter chart (at most 130 px), no wind row, short precipitation labels, at most 2 hints and 1 warning banner. |
| `auto` | Switches between `detailed` and `compact` by the width of the card. The threshold is `compact_width` (default 400 px). It follows resizing without reloading. |

Rules:

- Both ways are allowed: fixed through `mode`, or automatic through the card width.
- The existing default look stays unchanged (`detailed`), so updating from weather-chart-card changes nothing.
- Options set explicitly in YAML always win over the compact defaults.
- Sizes (icons, temperature, labels, chart height) are CSS variables of the card and scale with the width.
- The number of forecast columns depends on the card width (about one column per 6 em).

```yaml
type: custom:meteo-nexa-card
entity: weather.home
mode: auto
compact_width: 420
```
