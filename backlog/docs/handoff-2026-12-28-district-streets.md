# Street approaches in all three districts · 2026-12-28

PR #4 on `chore/exterior-envelopes` includes 15 camera presets and source elevations for all 1,100 buildings. The Tokyo and Shinjuku street exports use four Chiyoda and eight Shinjuku CityGML byte ranges. Tokyo contains 103,854 street triangles and Shinjuku 64,350. Shibuya retains its original 82,551. The Tokyo and Shinjuku models cover selected crossings and entrances predominantly on the east side. Shinjuku has no bus shelter layer in the selected data.

- A clean network build matched all three districts' transfer, street and underground files plus the west passage byte for byte. Blender 5.3.1 reopened all three saved scenes and passed `tests/blender-streets.py` with the expected 13, 13 and 11 street layers and elevated buildings.
- In Chrome, a label collision initially hid Yaesu JR bay 4. After adding short leaders to separate labels, all nine JR coach pins were selectable at 1140 × 815 and 360 × 790. Tapping bay 4 on mobile opened the south terminal guide. Choosing the Keiyo Line entrance showed 345 m mapped and a 1 m gap. Shinjuku exit P opened its transfer details. The suggestions now include entrance names when available.
- On the local static site, a projection check of each selected street shortcut placed 8 Shibuya, 21 Tokyo and 24 Shinjuku markers in frame at canvas widths 320, 360 and 830. This checks projection. Controls can still obscure peripheral pins and users may need to pan or zoom.
- `npm test` passed 64 checks, `npm run test:routes` passed 3 districts, lint and type checks passed, `npm run build` produced four pages at 104 kB initial JS, and `git diff --check` passed. The build reports outdated Browserslist data.
- **High** — Independent Claude Code review awaits login and North controls merge and publication. The published homepage still has the earlier Shibuya experience.
- **Medium** — Confirm current transit access, boarding assignments and unsigned levels in the field. OSM positions may differ from PLATEAU structures. Mobile testing used Chrome frames. No live operations or step-free guarantee. Public builds need PLATEAU and Overpass, client map tiles need GSI.

DONE_WITH_CONCERNS
