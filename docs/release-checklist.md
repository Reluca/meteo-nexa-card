# Release checklist (T-169)

Nothing here is done automatically. The owner decides when.

1. User test task passed (real Home Assistant, phone, own theme, a warning entity).
2. Trademark check for the name "MeteoNexa" (search engines, EUIPO/DPMA/USPTO, GitHub, HACS). Rename if needed.
3. Clarify the origin and licence of the inherited animated icons (see `THIRD_PARTY_LICENSES.md`).
4. Review README and screenshots for personal data (entity names, locations).
5. Make the repository public (`gh repo edit --visibility public`); check Actions are green, including the HACS action.
6. Tag `v1.0.0` (the workflow `release.yml` builds and attaches `meteo-nexa-card.js`); check the release assets.
7. Test as HACS custom repository on a clean Home Assistant.
8. Optional: icon for the Home Assistant brands repository; submission to the HACS default list.
9. Close milestone v1.0.0 in the backlog with the release link.
