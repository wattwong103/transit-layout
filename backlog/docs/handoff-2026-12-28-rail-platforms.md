# Platform geometry and operator guides · 2026-12-28

Branch `chore/exterior-envelopes` continues PR #4. Search Transfers for Platform 2, Yamanote, 山手線 or Keiyo Maihama. One platform feature may represent two tracks. Selection highlights the geometry and includes the full footprint in camera framing. Linear platforms remain open and create no implied walking area.

- On the OSM snapshot all 11 Shibuya, 21 Tokyo and 27 Shinjuku platform features have source-linked geometry. Line and operator hints cover 11, 20 and 27 respectively. Tokyo way 211240833 lacks a clear association. Neighboring stations use the observed stop-area relationship. References guard against renumbering.
- `npm test` passed 50 checks. `npm run test:routes` passed three district checks with unchanged pair counts. `npm run lint`, `npx tsc --noEmit`, `npm run build` (4 static pages, 103 kB initial JS) and `git diff --check` passed. Blender reopened all three new scenes and matched the 62, 53 and 135 area/edge identifiers against their inputs.
- **High** — Draft PR needs independent Claude Code review after login and North's release decision. No deployment on the task branch.
- **Medium** — Confirm platform service changes on operator signs. Missing signed levels, isolated platform paths, unknown gates and surface-only stop approaches remain. No on-site check. The separate Shibuya CityGML underground model is a promising interior source.

DONE_WITH_CONCERNS
