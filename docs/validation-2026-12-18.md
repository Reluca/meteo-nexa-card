# Validation report 2026-12-18

Scope: MeteoNexa Card 1.0.0 (`custom:meteo-nexa-card`, based on weather-chart-card v2.5.0 by VAdamec).
Status: draft. The automated part below was run; the part for a real Home Assistant is still open.

## Environment (automated checks)

| Item | Value |
|---|---|
| Home Assistant (Docker test instance, demo weather entities only) | 2026.11.3 |
| Browser | Chromium 159.0.8154.6 (Playwright, headless) |
| Card build | `dist/meteo-nexa-card.js` 1.0.0 |
| Entities | `weather.demo_weather_south` (daily forecast only), `weather.demo_weather_north` (daily, hourly, twice daily) |
| Dashboard | Own storage-mode dashboard with the card loaded as a JavaScript module resource |

## Forecast interface

The card reads forecasts through the WebSocket subscription `weather/subscribe_forecast`
(`subscribeForecastEvents()` in `src/main.js`, via `connection.subscribeMessage`), which is the current
Home Assistant way: updates are pushed, and the card unsubscribes on disconnect or reconfiguration. The service
`weather.get_forecasts` is not used anywhere in the source (no `callService`/`callWS`/`get_forecasts`) and is
not needed. It would only add polling and a response-returning service call.

## Checked automatically in the test instance

| Check | Result | Note |
|---|---|---|
| Hourly forecast (`forecast.type: hourly`) | passed | 7 forecast entries and the chart are shown |
| Navigate away and back (between two dashboard views, repeated 3 times) | passed | Card is removed and re-created; chart, 7 entries and the clock (`show_time`, ticking every second) return |
| Browser console and page errors | passed | 0 errors mentioning `meteo-nexa`; 0 console errors and 0 page errors from other sources during the whole run |
| Smartphone 390 px wide, touch, light | passed | Card fully visible; scrollWidth 372 = clientWidth 372; page width 390 = viewport |
| Smartphone 390 px wide, touch, dark | passed | Same figures; dark scheme active and rendered legibly |
| Desktop 1200 px, light | passed | scrollWidth 490 = clientWidth 490; page width 1200 = viewport |
| Desktop 1200 px, dark | passed | Same figures |
| Missing weather entity | passed | Message "Weather entity ... is unavailable." instead of an error |
| `sun.sun` missing or state `unknown` | passed | No exception; chart and 7 entries still rendered |
| Entity without hourly support (configured hourly) | passed | Message "This weather entity does not support hourly forecasts."; no subscription |
| Unit tests (`npm test`: lint, build, Playwright) | passed | 20 of 20 tests |

Notes on the run:

- The `sun.sun` cases were simulated by handing the card a copy of the `hass` object without that state or with
  state `unknown`; the real instance always provides the sun.
- On the 390 px viewport the card shows 6 instead of 7 forecast entries (width based, by design).
- Demo data is random and partly implausible (e.g. -24 degrees, 33424 hPa, unknown wind bearing shown as "?"). This
  is a property of the demo integration, not of the card.
- Screenshots were taken for visual inspection only.

## Still to be checked by the user in the own Home Assistant

Not covered by the automated run, because it needs real providers, the real theme and a real phone.

| Check | Result | Note |
|---|---|---|
| Hourly forecast with the real weather provider | open | Provider must support hourly forecasts |
| Navigate away and back (card, forecast, clock return) | open | Also after switching tabs or browser sleep |
| Browser console without errors containing "meteo-nexa" | open | Open developer tools, reload, filter for the name |
| Smartphone (real device or companion app) | open | Layout, touch scrolling, no horizontal overflow |
| Light and dark theme with the own theme | open | Theme variables of the own setup |
| Missing or unknown entities (sun, alternate sensors) | open | E.g. temporarily rename an alternate sensor |

Already confirmed by the user in the own Home Assistant: the card appears, chart style 2 works, the visual editor works.

## Limits

Test instance and provider are synthetic. This report does not prove HACS installation, behaviour with real
weather providers, or custom themes. `docs/compatibility.md` is unchanged and can link to this report once the open
checks are done.

## Update for 1.0.0 (automated)

- `npm test`: lint and build clean, 26 unit tests and 128 browser tests pass (20 inherited, the rest for the new features and a matrix of 67 settings).
- Real Home Assistant frontend (Docker test instance, version 2026.11.3, own dashboard, template weather entity with
  49 hourly and 7 daily entries, fictional warning entity): 10 screenshots (daily, style 2, hourly, comfort dark,
  warnings, 48 hours, auto/compact on a phone width, light and dark) with 0 console errors and 0 page errors.
- Not covered automatically: real weather providers, the real warning integration, the own theme, a real phone.
  These are the steps of the user test task.
