# Release checklist (T-169)

Nothing here is done automatically. The owner decides when.

1. User test task passed (real Home Assistant, phone, own theme, a warning entity).
2. Trademark check (a first web search found no existing mark or product named "MeteoNexa"; the official registers EUIPO, DPMA and USPTO still have to be searched by the owner) for the name "MeteoNexa" (search engines, EUIPO/DPMA/USPTO, GitHub, HACS). Rename if needed.
3. ~~Clarify the origin and licence of the inherited animated icons~~ Done: style 1 Meteocons (MIT), style 2 amCharts (CC BY 4.0, credit given in README and `THIRD_PARTY_LICENSES.md`).
4. Review README and screenshots for personal data (entity names, locations).
5. Make the repository public (`gh repo edit --visibility public`); check Actions are green, including the HACS action.
6. Tag `v1.0.0` (the workflow `release.yml` builds and attaches `meteo-nexa-card.js`); check the release assets.
7. Test as HACS custom repository on a clean Home Assistant.
8. Optional: icon for the Home Assistant brands repository; submission to the HACS default list.
9. Release notes (GitHub release, blog post, changelog) point to the **examples and instructions**: `docs/data-sources.md` and the `examples/` folder (weather sensors, air quality, pollen). Check that the examples contain no personal data (coordinates, entity names, locations).
10. Close milestone v1.0.0 in the backlog with the release link.

## Release 1.1.0
- [x] Test task passed (T-195), changelog and docs updated, version 1.1.0, screenshots refreshed (`tools/screenshots`).
- [ ] Commit, tag `v1.1.0`, push (only on the owner's instruction); check the workflow and the release asset.
- [ ] GitHub release text: `docs/release-notes-1.1.0.md` (points to data sources and `examples/`).
- [ ] Close milestone "MeteoNexa v1.1.0" in the backlog with the release link; announcement drafts in the project folder.


## Release 1.2.0
- [x] Test task passed (T-207), changelog and docs updated, version 1.2.0 (package.json, lock), new screenshots (`classic-header-*`, `extra-rows-*`).
- [ ] Check the date in the changelog (2026-12-23) against the real release day.
- [ ] Commit, tag `v1.2.0`, push (only on the owner's instruction); check the workflow and the release asset.
- [ ] GitHub release text: `docs/release-notes-1.2.0.md`.
- [ ] Close milestone "MeteoNexa v1.2.0" in the backlog with the release link; announcement draft in the project folder.
- [ ] Reply in the issue of the fork author (draft in `Veröffentlichung/6_Update-1.2.0.md`).
