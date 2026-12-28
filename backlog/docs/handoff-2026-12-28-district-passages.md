# Tokyo and Shinjuku underground passages · 2026-12-28

PR #4 uses two additional Tokyo Metropolitan Government / PLATEAU 2023 underground buildings. Open `#tokyo-underground` or `#shinjuku-underground`. Both models use the corresponding district origin and EPSG:6697 heights. They are independent of the walking graph.

- Tokyo tile 53394611 covers the Yaesu-side B1 passages. Shinjuku tile 53394536 covers the northern district. The exporter triangulates non-triangular faces in their dominant plane. Shinjuku has building-level boundary surfaces outside of individual rooms. The GSI plane sits below each model to keep Tokyo's below-zero floors visible.
- Blender 5.3.1 reopened and rendered 26,375 and 35,956 triangles respectively, matching the browser files. Chrome at 1140 × 815 showed the Tokyo projection and opened the central hall. At 360 × 790 all five Shinjuku pins appeared. The north passage, City button and mobile Underground button worked.
- `npm test` passed 61 checks. Three route checks passed. `npm run lint`, `npx tsc --noEmit`, `npm run build` (4 pages, 104 kB initial JS) and `git diff --check` passed.
- **High** — Independent review and release by North are outstanding.
- **Medium** — Inspect updated construction and actual entrances before connecting these surfaces to navigation. Viewpoints are descriptive, access is unverified, and a Chrome phone frame cannot establish hardware performance.

DONE_WITH_CONCERNS
