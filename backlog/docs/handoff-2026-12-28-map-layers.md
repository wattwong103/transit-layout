# One district map · 2026-12-28

Draft PR #4 now keeps one geographic canvas and camera for the PLATEAU city, street surfaces, concourses, Shibuya west passage, GSI map and OSM routes. Interior models load on demand. The Shibuya floor guide remains a schematic overlay because its coordinates are illustrative. The viewer preserves the trip when opening and closing the guide.

The default map omits background transit lines and search pins. The selected walk uses a continuous pink stroke with a white border. Shibuya has 22 switches. Try Layers, Interior, Zoom to, the building opacity slider and the directory level filter. Added illustrative glazing, floor tiles, wall trim and shadows on existing geometry. District changes start with default layer settings.

## Checks

- `npm test` passed 86 checks. `npm run test:routes` passed 8 checks. Lint and TypeScript passed. The static build generated 5/5 including the SVG icon, with 105 kB initial JS.
- Chrome at 1280 × 820 retained the trip URL and the same geographic canvas across 22 toggles, camera changes, Floor guide, gate leg selection, Trace walk and a west passage jump. Checked the Shibuya east bays, east stairs and level −2 network. The Shinjuku west bay shortcut now resolves independently from the Shibuya west passage.
- A 360 × 790 Chrome viewport showed all 7 and 6 pins on the respective Yaesu floors and all 12 Busta departures. The trip card now leaves the route clear and can be collapsed.

## Follow-up

- **High** — Claude Code is signed out. Independent review and North's merge are pending before Pages publication.
- **Medium** — Check on a physical phone and compare with signage on site. PLATEAU heights and OSM levels differ. The layers share horizontal coordinates, and overlapping shapes do not establish a walk. No changes to the routing data or verified coverage.
- **Low** — The build reports outdated Browserslist data.

DONE_WITH_CONCERNS
