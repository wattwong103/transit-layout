# Shibuya west passage and boarding guides · 2026-12-28

Draft PR #4 on `chore/exterior-envelopes` builds on the multimodal handoff. The site entry point stays at Shibuya.

- Open West passage (`#west-passage`) from the Shibuya city page. Inspect all four sections or switch to Shell and Locate. The new adapter checks the pinned UC24-13-02 archive, reads 40 leaf tiles and preserves 342 distinct feature IDs. The model includes ten floor surfaces and 122 interior fixtures. Height stays on the archive ellipsoid. Relative rises are 7.8 m at the east stairs and about 2.1 m along the west slope.
- Use the README Blender command with `west` to regenerate the editable scene. Blender 5.3.1 saved and reopened it with all 342 IDs. A background render showed the three flights, landing and branches. The 24,903-triangle web GLB had no zero-length exported normals despite normalization warnings. A separate clean `npm ci` and public-source build produced an identical passage file. The largest archive bounds difference printed as 0.0000 m. This only tests conversion consistency.
- Chrome frames at 1140 × 815 and 360 × 790 exercised the cutaway, stair detail, shell and map. A follow-up changed the locator to zoom 18, hid loading pins and added bounds and separation checks for mobile labels. No hardware phone or field visit.
- The operator hints cover 27 Shibuya pins matched by ID and number. Other airport and Mark City hints are separate. English and Japanese searches for Shimbashi returned 51, 58, 59. Bay 5 returned just 5. The Tokyo guides distinguish nine JR bays from thirteen underground bays. The served Hachiko Exit to bay 51 still yielded 203 m on mapped paths and a 9 m gap. The 2018–19 pedestrian extracts examined for the three station areas lacked underground level coverage in the local sample and were excluded.
- Final verification ran `npm test` (40 passed, 0 failed), `npm run lint` (clean), `npx tsc --noEmit` (exit 0), `npm run build` (4 static pages, 103 kB initial JS), and `git diff --check` (clean). Browserslist printed an age notice.

## Follow-up

- **High** — Independent Claude Code review is pending. The local CLI was signed out. North owns the merge and Pages release. Leave the PR in draft.
- **Medium** — Check operator changes and validate current walkway access, construction, bay positions and accessible connections on site. The 2024 passage is a model inspection view. It provides no verified routing connections. The destination hints are a selection and can change.
- **Medium** — A clean build requires working public data hosts. Check the source register if an archive hash changes. A live GSI outage can remove the basemap.

DONE_WITH_CONCERNS
