# Parking and taxi access · 2026-12-28

Draft PR #4 adds Nearby parking, inbound and outbound ramp hints, and parking guide links for Mark City, Yaesu and Subnade. Drive opens external directions for a parking area, an apparent inbound entrance or a rental facility. Walking and transit directions remain available. The operator references and limitations are in README.md. The unnumbered west Toei stop is searchable separately from east bays 71 and 72.

- The December 27 snapshot contains 165 car records including 13 apparent vehicle entrances and 13 exits. Unknown, restricted, outbound and pedestrian access points are excluded from driving destinations. The three parking suggestions are ranked by horizontal distance, without road-network or capacity assumptions.
- MLIT's Busta Shinjuku floor guide places taxis on the 3F arrivals deck and restricts private vehicles. The browser supplies that signed label and map level 2. The raw OSM and Blender marker has no mapped level. Version 9 excludes the unlevelled marker from ground path matching. Recompiling the prior version showed two reachable rail platforms from that taxi marker, now zero. There was no previous exit-to-taxi path. Shibuya's taxi entries link to the west plaza suspension notice.
- `npm test` passed 79 checks, `npm run test:routes` passed 8, lint and type checks passed, the build yielded four pages at 105 kB initial JS and diff hygiene passed. The rebuild with fresh Overpass inputs matched all ten transfer and detail assets. The local site still served 1,100 buildings and 967 place records. Hachiko to 51 remained 203 m with the same 9 m end gap.
- A React test with simulated graphics, browser history and clipboard loaded Busta 3F, found no Drive link, selected a nearby car facility and confirmed the resulting external driving link. The Chrome window became unavailable before the link, gate and parking work. The earlier terminal checks used Chrome frames.
- **High** — Claude Code remains signed out. Independent review and maintainer merge are required before Pages publication. The public site still shows the prior Shibuya homepage.
- **Medium** — Confirm signs, access restrictions, temporary works and pedestrian connections in the field. Inferred ramp direction is not official permission. Test the new controls in a browser and on a phone. Counts of bus or terminal records lacking a mapped walk from any exit remain 8 / 20 / 16.
- **Low** — The build reports outdated Browserslist data.

DONE_WITH_CONCERNS
