# Shibuya underground cutaway · 2026-12-28

PR #4 now includes the Shibuya underground building from Tokyo Metropolitan Government / PLATEAU 2023. Use `#underground`. The earlier `#west-passage` cutaway remains a separate model. Their height datums differ. No graph edges were generated from either model.

- Verified compressed range and uncompressed digest for tile 53393596. Three rooms contain 145 floor features, 1,802 walls with their own geometry, 188 doors, 23 windows and five installation groups. 132 additional wall records consist of openings without their own wall polygons. The cutaway omits ceilings and exterior surfaces. The web model batches 38,251 triangles into 12 meshes. Blender 5.3.1 reopened all 12 meshes, checked the floor and door counts and rendered 38,251 triangles.
- Chrome frames at 1140 × 815 and 360 × 790 exposed five selectable camera positions each. Verified the east hall detail, north-up floor plan, locator, phone shortcuts, west stairs and Japanese Yamanote lookup. The five labels describe viewpoints. They do not establish which door or level a person can enter.
- `npm test` passed 52 checks. `npm run lint`, `npx tsc --noEmit`, `npm run build` (4 static pages, 103 kB initial JS) and `git diff --check` passed.
- **High** — Independent Claude Code review and North's merge remain pending. Pages has not changed.
- **Medium** — Confirm current construction, public access, door usage and vertical datum alignment before any routing integration. The phone check used a Chrome frame. Fresh builds need PLATEAU range support.

DONE_WITH_CONCERNS
