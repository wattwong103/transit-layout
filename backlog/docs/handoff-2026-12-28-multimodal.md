# Station Atlas handoff · 2026-12-28

## Scope

Branch `chore/exterior-envelopes` integrates the B2 changes from `chore/b2-interior`, the separate illustrative district and the new geographic viewer. This supersedes the earlier Shibuya exterior study. The published main branch was checked first. It had a schematic Shibuya station, eight places and 20 diagram exits. No workflow changes are required. Use `#shibuya`, `#tokyo`, `#shinjuku`, `#station`, `#plan` or `#diagram`. Kajicho supplied visual inspiration only.

## Acceptance checks

- Display the Shibuya surroundings on GSI, inspect real station access points and transit facilities, and switch to Tokyo and Shinjuku. The PLATEAU extracts use 489, 175 and 436 buildings respectively. All 1,100 IDs and their model bounds matched between local Blender exports and a fresh source build.
- Provide a searchable stop directory and a route preview on connected mapped paths. The 2026-12-27 UTC extract after closure filtering contains 230, 331 and 406 records. Nearby stops are included. These counts cannot establish full station coverage.
- Support interstation travel with external directions. Keep official operator guides available and distinguish the signposted floor from a mapped level. Keep Shibuya A12 and B5 in the diagram when coordinates are unverified.
- Run `npm test` (32 passed, zero failures), `npm run lint` (no warnings or errors), `npx tsc --noEmit` (exit 0), `npm run build` (four static pages generated, 103 kB initial JS) and `git diff --check` (clean). A clean install and fresh asset build also passed before the final UI and closure changes. Browser support data generated an age notice.
- Desktop Chrome opened the local Pages export and found both Haneda boarding locations. Chrome frames at 390 × 844 and 360 × 680 showed the B2 fixtures and rotated floor, selected exits, loaded all districts, plotted the local route, and swapped external directions from Shibuya A8 to Shinjuku 5a. Hachiko Exit to bay 51 had a 203 m mapped path and 9 m unmapped at the bay. Reversing the route reversed the gap. No hardware phone or on-site test.
- Blender 5.3.1 generated three editable reference scenes with separate building, walkway, platform and point collections. Use the README to reproduce. No source data, exports or agent files are tracked.

## Release gates

- **High** — North owns the merge. Obtain the independent Claude Code review before publication. The CLI reports signed out, and unattended Antigravity review is excluded by the shared protocol. The PR should remain a draft. The existing Pages workflow runs after merge.
- **Medium** — Check transfer bay assignments, platform access, level tags and current construction against operators and field observations. Real-time, accessible and fare-aware door-to-door routing remain unverified. Confirm terminal-level pins before adding bay-specific geometry.
- **Medium** — A fresh build depends on PLATEAU range requests and Overpass availability. The browser uses live GSI tiles. Recheck the pinned ranges if an archive changes and use local extracts as documented for offline development.

DONE_WITH_CONCERNS
