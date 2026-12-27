# Shibuya street approaches · 2026-12-28

PR #4 adds six verified CityGML ranges from Shibuya PLATEAU 2023. The viewer now places 489 buildings at source elevations. Five cutaway views show street detail and link nearby OSM pins to Transfers. Six bays have a return shortcut. A missing LoD3 model falls back to schematic streets.

- Indexed 82,551 triangles in 13 layers. Confirmed every expanded float32 coordinate matched the original. GLB size dropped from 5,955,132 to 1,116,776 bytes. Blender 5.3.1 reopened all 13 layers beside 489 elevated buildings.
- A clean install and public build reproduced the street data before indexing. The final indexed production build passed with 4 static pages and 103 kB initial JS. `npm test` passed 56 checks. `npm run test:routes` passed all three districts. Lint, TypeScript and diff checks passed.
- Chrome at 1140 × 815 and 360 × 790 showed towers obstructing the original views. After applying the cutaway, the east shelters, sidewalks and tactile lines were visible alongside bay 56 and 58 pins. The phone frame showed B2 and B3. Selecting bay 71 opened the Ikebukuro detail and returning from the street preserved the selection.
- Blender follow-up found 9,325 duplicate triangles within the source layers, leaving 73,226 unique faces in Blender. The web mesh retains all source triangles. A first render showed partially hidden crossing stripes. Reversible display offsets restored the visible stripes at bays 56 and 58. The Blender scene check failed before the fix and passed after reopening the saved scene. A fresh network build independently matched all three transfer files and the street, underground and passage GLBs byte for byte. The 59 unit tests, three district checks, lint, typecheck, static build and diff checks passed.
- **High** — Independent Claude Code review and North's merge remain pending. Pages has not changed.
- **Medium** — Verify construction, alighting rules and entrance positions on site. The 2023 furniture coverage is mostly east of the station. OSM positions and GSI tiles can differ from modeled features. Mobile testing used a Chrome frame.

DONE_WITH_CONCERNS
