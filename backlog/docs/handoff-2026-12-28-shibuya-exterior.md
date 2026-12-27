# Shibuya exterior and geographic reference

## Scope

On `chore/exterior-envelopes`, the station explorer retains its schematic building footprints and exit relationships. The 3D Buildings view uses a separate, lazily built streetscape and eight selectable meshes. Its façade treatment, planted terraces, PV arrays, street layout, station skylights and trees are illustrative. The combined view keeps translucent buildings. Select View district or load `#buildings` to see the new exterior.

## Geographic reference study

A separate local viewer reads an embedded Blender GLB and requests [GSI pale tiles](https://maps.gsi.go.jp/development/ichiran.html) live at zoom 17. Model views fade the map. Map only displays the basemap at full opacity. This prototype and its data are outside the source tree.

- Adapted from the [Tokyo Metropolitan Government / PLATEAU Shibuya 2023 catalog](https://www.geospatial.jp/ckan/dataset/plateau-13113-shibuya-ku-2023), CityGML v4 resource `13113_shibuya-ku_pref_2023_citygml_2_op.zip`. See the [PLATEAU site policy](https://www.mlit.go.jp/plateau/site-policy/). This is a separate source from the west passage archive in the earlier audit.
- The local extraction used only building mesh files 53393585, 53393586, 53393595 and 53393596. The sample retained features whose outline bounding-box centers fell within 320 m east or west and 270 m north or south of 139.7016 E, 35.6581 N. All 489 retained buildings had LoD2 surfaces. The four named features are Mark City, Hikarie, Shibuya Stream and Cerulean Tower Tokyu Hotel. Other buildings remain unnamed.
- The input declares EPSG:6697. The local model projects the horizontal coordinates to EPSG:3857, subtracts the projected origin and scales by the cosine of its latitude. Blender uses X east, Y north and Z up. Each mesh subtracts its own minimum elevation, preserved in the `z0` property. The viewer uses X east, Y up and Z south. The original GML identifier is in `key`. Surface triangulation, flat bases and material colors are display transformations.
- Export checks matched 489 unique identifiers and all six bounding coordinates per building within 0.001 m of the prepared local meshes. This measures file conversion only. Survey accuracy, terrain, access points and dates of individual buildings remain unverified.

## Checks and next owner

All 18 tests passed, along with lint, type checking, production build and diff whitespace checks. Desktop Chrome verified district selection, the Hikarie–B5 relationship and mode changes. At 390 × 844 and 360 × 680 in desktop Chrome frames, the B2 filter exposed B5, B6, B7, C1, C2 and C3. The geographic viewer loaded all 16 GSI tiles and supported switching views and focusing Hikarie.

North owns visual direction. The next implementer should verify independent ground control points and entrance locations before combining geographic and schematic layers. Obtain independent code review before publication. The work remains local and uncommitted.

DONE_WITH_CONCERNS
