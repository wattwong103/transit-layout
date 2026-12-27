# Walking previews · 2026-12-28

Draft PR #4 on `chore/exterior-envelopes` continues the west passage and boarding changes. From Transfers select a start, then choose **With walk preview**, **Skip stairs & escalators** or a destination. **Trace walk** follows the selected path in order. It shows rounded horizontal segment lengths, compass headings, mapped level changes and known gaps. The line stops at the last mapped endpoint.

- The directory now uses one shortest-path tree per local origin and stair preference. Crossing segments are traversable. They no longer attract guessed stop approaches. Only directional escalators enter routing. The Blender importer separates crossings and escalators from the other path types. Versioned local extracts refresh when the graph format changes.
- OSM alighting tags identified four Shibuya, six Tokyo and four Shinjuku records. They remain selectable and carry warnings. The Shibuya set includes 10, 21 and 24. The tag alone cannot establish current operating restrictions.
- Verified `npm test` (47 passed), `npm run lint` (clean), `npx tsc --noEmit` (exit 0), `npm run build` (4 static pages, 103 kB initial JS), `npm run test:routes` (3 passed) and `git diff --check` (clean). Browserslist and Three CommonJS notices remain.
- Chrome at desktop width found 62 local bus records from Hachiko Exit, 54 with mapped walks and 53 after excluding tagged stairs and escalators. Bay 5 had no walk. Bay 10 showed the alighting label. Bay 51 displayed the 203 m walk with a 9 m end gap. Before the final filter changes, the 1140 × 815 frame exercised Japanese destination search, all nine walk sections and reversal. The adjacent 360 × 790 frame displayed four unobstructed west passage markers. The final filters have no hardware phone check.
- On the 2026-12-27 UTC snapshot the reproducible district test checked all 59,367 directed exit-to-non-exit pairs. Shibuya returned 2,695 of 6,169, Tokyo 10,886 of 19,558 and Shinjuku 17,562 of 33,640. Excluding tagged stairs and escalators left 2,608, 8,592 and 13,166 respectively. A computed path can have endpoint gaps.

## Follow-up

- **High** — Independent Claude Code review and North's release decision are outstanding. Claude CLI still reports signed out. Keep draft until reviewed. Pages remains on main.
- **Medium** — Nine Shibuya, 20 Tokyo and 16 Shinjuku bus and coach records had no mapped walk from any exit in the snapshot. Check the pedestrian plaza near Shibuya Bay 5 and approaches to 22 and 23. Mark City has a terminal marker on 5F, with no confirmed last segment. Check field conditions before adding any connectors. The filter is not an accessibility assessment.
- **Medium** — The extract is sensitive to mapped levels, construction and operator changes. Recheck after refreshing via Overpass. The live GSI map and clean-build data sources require network access.

DONE_WITH_CONCERNS
