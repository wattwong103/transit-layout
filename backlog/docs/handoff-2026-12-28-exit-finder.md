# Destination-first transfer planning · 2026-12-28

PR #4 now offers up to three mapped exit approaches for stops, platforms, taxi stands, parking and bicycle facilities in all three districts. Directed edges reverse during lookup. The chosen walk runs forwards. Suggestions exclude two legacy Shibuya numbers and label endpoint gaps. They start outside the fare gate and do not establish access through it.

- OSM format 6 removes the erroneous coach override on Shibuya bay 29. Shibuya Cultural Center Owada lists a local shuttle there. The dataset retains the OSM location. Odakyu bay 3 now has destination hints. Tokyu's Mark City guide separates services at bays 91 and 92. They share one terminal marker. See the README for operator links.
- `npm test` passed 59 checks. `npm run test:routes` passed three districts, including the forward feasibility of the top suggested exits for bus, coach and taxi markers. `npm run lint`, `npx tsc --noEmit`, `npm run build` and `git diff --check` passed. Static export produced four pages with 103 kB initial JS.
- Chrome showed B6, C3 and Miyamasuzaka for bay 51. With stairs skipped, selecting B6 preserved 36 m on mapped paths and a 9 m end gap. Searching 河口湖 opened the shared 5F terminal and directions for lift 5 and lift 6.
- **High** — Independent Claude Code review and North's release decision remain pending.
- **Medium** — Check current departures and on-site access. The exit list does not consider the passenger's current location. No live accessibility or holiday schedule feed. Gaps could contain physical barriers. The 5F terminal has no connected mapped walk.

DONE_WITH_CONCERNS
