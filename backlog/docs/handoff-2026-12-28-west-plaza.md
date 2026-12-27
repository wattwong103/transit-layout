# West plaza and departure floors · 2026-12-28

PR #4 adds two Shibuya west plaza views. A bus marker within a pedestrian square can use the nearest shared sidewalk node on its boundary if the normal 12 m lookup fails. The graph retains the original edges. In the December 27 extract this changes only Shibuya bay 5. Chrome showed A8 to bay 5 at 197 m plus a 25 m gap. Reversing moved the gap to the start. The projection check covered 26 Shibuya, 21 Tokyo and 24 Shinjuku shortcuts at three viewport widths.

The transfer view isolates the departure floor for 7 Yaesu A bays, 6 Yaesu B bays and 12 Busta bays. Check the operator's departure board for today's assignment. Busta labels B6 and D12 collided on the first pass. After camera adjustment, Chrome at 360 × 790 exposed all 12 and D12 opened correctly. Searching Yaechika returned 13 results and selecting each terminal isolated its own floor. The directory filter remains independent of this camera focus.

- `npm test` passed 68 checks, `npm run test:routes` passed 5 including the two projection checks, lint and TypeScript passed, and the static build generated four pages with 104 kB initial JS. Route checks found 31,172 paths among 59,367 exit pairs. Shibuya has 8 uncovered bus or coach records, Tokyo 20 and Shinjuku 16. These include nearby stops and terminal records.
- **High** — Independent review and maintainer merge are still pending. Pages is unchanged.
- **Medium** — Current bus islands can differ from PLATEAU 2023 road geometry. Never treat a street pin as a crossing. Confirm physical access, particularly the gap on the approach to bay 5, and test on a phone. The terminal instructions link to the operators. They do not add pedestrian edges across unmapped floors.

DONE_WITH_CONCERNS
