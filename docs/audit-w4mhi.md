# Audit against the W4MHI weather card (T-178)

The W4MHI card was used as a source of ideas and a checklist of typical weaknesses. **No code was copied** and no
amCharts icons are used (see `Analyse_W4MHI` decision: base stays this project, ideas were re-implemented).

| Audit item | Status in MeteoNexa Card | Test |
|---|---|---|
| Weekday and hour names must follow the time zone (server zone) | fixed: uses `hass.locale.time_zone` when set to `server` | `features.spec.js` (server time zone, invalid zone ignored) |
| 16-point compass (WNW and NNW were wrong) | fixed in `units.js` | `tests/unit/units.test.mjs`, wind label test |
| Column alignment when a day has no low temperature | already handled, covered | `features.spec.js` robustness |
| Feels-like and values of 0 degrees disappear | handled, zero stays visible | compatibility tests |
| Units of wind and pressure (Bft, mph, m/s, inHg, mmHg) | one conversion module | unit tests |
| Theme colours | read from the card element, light and dark checked | screenshots in both themes |
| Resize while visible | observer, mode follows width | mode tests |
| Invalid `last_changed` | no exception | compatibility tests |
| Missing sun entity or `unknown` | falls back to the `is_daytime` flag | validation report |
| Subscription leaks when switching entity or type | one subscription per type, cleaned up | `features.spec.js` |
| Missing wind bearing / unit | row stays intact | `features.spec.js` robustness |
| Dense hourly data (24 to 48 slots) | label thinning, shorter labels, no points | screenshots, `features.spec.js` |
| Editor with native controls | kept from the base | `editor.spec.js` |
| Right-to-left gradient problem | not applicable (no gradient used) | none |
