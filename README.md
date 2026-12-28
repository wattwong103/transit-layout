# Transit Layout

[Station Atlas](https://wattwong103.github.io/transit-layout/) opens at Shibuya. Choose Tokyo or Shinjuku from the header. Use `#shibuya`, `#tokyo` or `#shinjuku` to open a district directly.

## Map layers

The city, streets, transit network and PLATEAU interiors share a camera. **Interior** reveals the concourse in place. **Zoom to** frames a hall, a street or Shibuya’s west passage. Select a modeled floor to inspect a smaller area. **Back to trip** returns to the current endpoints. **Floor guide** opens Shibuya’s schematic drawings over the map and keeps the trip in memory.

Open **Layers** to mix walking paths, stairs, rail tracks, platforms, halls and stops. These network layers start hidden to keep the selected route legible. **Show results on map** adds directory pins. **Mapped level** filters the surrounding network and directory while the full walk stays visible. **Selected trip** controls the walk and selected platform or plaza highlight. **Stop pins** controls endpoint and bay markers.

Buildings fade automatically when inspecting routes or interiors. Set the opacity manually or select **Auto**. Switch off walls and fixtures for a floor projection, or hide street markings, furniture, buildings or GSI tiles separately. **Defaults** restores the layer settings. **Reset** recenters the camera. Both keep the trip.

Compare horizontal locations only. The software draws the city, PLATEAU cutaways and OSM transfer geometry in successive passes with different height references. A visual overlap cannot establish a connection. Window bands, floor tiles, colors and lighting are illustrative finishes on the existing meshes.

## Explore a transfer

1. Choose **3D** to orbit or **Top** for a north-up plan. Teal paths show walkways. Orange indicates stairs and yellow marks rail platforms. The display separates levels vertically for clarity.
2. Choose a pin or search the directory. On a phone, use **Explore**. Try Hachiko Exit, A8, Yamanote, Mark City or a bus number. Change the category to view only local buses, highway buses, trains, taxi stands, car facilities, gates, lifts or cycle parking.
3. Select **Start here** and choose an endpoint. **Continuous walks only** filters the directory to places connected by mapped paths. **Skip stairs** excludes mapped steps and escalators. Barriers or unmapped stairs can still exist. The pink line follows mapped paths. Labels A and B mark the endpoints. The distance covers the mapped walk and excludes any reported gaps. **Trace walk** focuses on each section in order, with a dot at its end. Headings use eight compass directions. **Reverse** recomputes the route in the other direction.
4. Switch stations after selecting a start to plan a trip between districts. **Walk** and **Transit** pass the selected coordinates to Google Maps. For a drive, open **Nearby parking** or search the **Car** directory. Selecting a car park changes the destination. **Drive** opens Google Maps for a parking area, inbound ramp or rental office. A selected car origin is included when it also supports driving. Otherwise choose the starting location in Maps.
5. Select **Copy link** to reopen the place or trip on another device. You can also copy the browser address. The link includes the district, public map IDs, place types, displayed references and stair preference. Opening a link recomputes the trip from the current map. A missing, reclassified or renumbered endpoint prompts a new search. The link does not store a particular camera angle or walking section.

Use operator maps and local signs for current boarding assignments, restricted areas and accessible routes. Coverage includes nearby stops and duplicate or legacy map records. The public map can be incomplete or outdated. There are no live departures or closure feeds.

### Cars and taxis

Nearby parking lists up to three places by straight-line distance from a selected pin. An anonymous facility's name shows its distance and compass bearing from the district map center. An area marker may be far from its driveway. The car directory distinguishes entry and exit labels, one-way service roads ending at a ramp, pedestrian-only links, restricted sites and unconfirmed access. Check fees, availability and entry signs. See [Mark City parking](https://www.s-markcity.co.jp/access/?content=about_parking), [Yaesu parking](https://www.yaechika.com/access/) and [Subnade parking](https://www.subnade.co.jp/about/parking/).

In Shibuya, check the [Tokyo Taxi Center suspension notice for the west plaza](https://www.tokyo-tc.or.jp/news/driver/000442/) during construction. At Busta Shinjuku the taxi rank is on [the 3F arrivals deck](https://www.ktr.mlit.go.jp/ktr_content/content/000908560.pdf#page=19). The viewer places its unlevelled OSM pin on the arrivals floor and excludes it from ground walking previews. [Private vehicle access is restricted](https://www.ktr.mlit.go.jp/toukoku/toukoku00002.html).

### Boarding guides

Search **West Ikebukuro** for the unnumbered west stop marked with a star on [Toei's Shibuya map](https://www.kotsu.metro.tokyo.jp/bus/noriba/shibuya.html). East departures for Ikebukuro and Waseda use bays 71 and 72 respectively.

For a train-to-bus example, start at Shibuya **Platform 3** on the Toyoko and Fukutoshin lines, then choose **Bay 51**. Leave **Continuous walks only** off. When the paths reach opposite sides of the same ticket gate, switch between **A → Gate** and **Gate → B**. Each side has its own trace. Confirm fare, gate direction and access on site. Neither walk crosses the gate. Some walks stop short of the platform marker or bay. A platform reference point can be several car lengths from the stairs.

For stairs tagged with only one level, a second landing level can be inferred when both endpoints share nodes with explicitly levelled footpaths, each floor is unambiguous, one matches the stair level and the mapped incline agrees with their order. The viewer cannot verify these inferences on site.

In the directory, try **Platform 2**, **Yamanote**, **山手線** or **Keiyo Maihama**. Paired platform numbers are searchable individually. A selected platform turns rust red until a walk is shown. An open platform line is drawn as a narrow strip, with no inferred walking area. Line hints require matching map identifiers and references. The hints use operator guidance including [JR East Tokyo](https://www.jreast.co.jp/estation/stations/1039.html), [JR East Shinjuku](https://www.jreast.co.jp/estation/stations/866.html), [Shibuya station](https://www.jreast.co.jp/estation/stations/808.html) and the [Tokyu floor guide](https://www.tokyu.co.jp/railway/station_map/pdf/ty01-shibuya_2.pdf). Use the operator link on a selected platform for current details. A mapped platform may include both tracks or represent an adjacent station.

Try **Bay 5** for an exact bay match. **Shimbashi** or **新橋** finds east bays 51, 58 and 59 with their different via points. Selected destinations for 27 Shibuya stops were checked in December 2026 against [Tokyu](https://transfer.navitime.biz/tokyubus/pc/diagram/BusAboardMap?stCode=00240084), [Keio](https://transfer.navitime.biz/bus-navi/pc/diagram/BusAboardMap?stCode=00018469) and [Toei](https://www.kotsu.metro.tokyo.jp/bus/noriba/shibuya.html). These hints depend on both the OSM ID and the matching stop number. At Tokyo Station check the terminal on the ticket first. The [JR terminal at Yaesu South](https://www.jrbuskanto.co.jp/jwp/bus_stop/tokyo) and [underground A and B](https://bt-tokyoyaesu.com/floormap/) have separate boarding areas.

### Start with a destination

Select a bus stop, coach bay, taxi stand, parking facility or platform before choosing a start. Open **Walk from an exit** for up to three exit options, sorted by horizontal walk distance plus any endpoint gaps. The search follows the network backwards so directed paths lead toward the destination. Choosing an exit calculates the forward trip. This comparison starts at the exit. It cannot establish how to reach it from inside the station.

Shibuya also includes the [Odakyu departures at bay 3](https://transfer.navitime.biz/odakyubus/pc/diagram/BusAboardMap?stCode=00070333) and the [Owada shuttle at bay 29](https://shibu-cul.jp/access). Check the shuttle calendar for holiday suspensions. Search for **河口湖** or **Kawaguchiko** to see the [Mark City 5F assignments](https://transfer.navitime.biz/tokyubus/pc/diagram/BusAboardMap?stCode=00240143). Use **Getting to Mark City 5F** for the [operator's approach guidance](https://www.tokyubus.co.jp/airport/terminal/pdf/smc_guide_jp.pdf). [Fukuras bay 9](https://www.tokyubus.co.jp/airport/easylim-shibuya.html) and Mark City bay 92 are separate airport departure points.

For Shibuya **Bay 5**, the path ends on the sidewalk at the edge of the highlighted pedestrian plaza. The reported gap is straight-line separation from the pin. Follow signs on site. If the usual 12 m lookup fails, a bus pin inside a public pedestrian area can use the closest sidewalk node shared with that area's boundary on the same mapped level. This adds no network edges.

Select **Bay A01** or **Bay B11** in Tokyo, or **Bay A1** in Shinjuku, before setting an origin. The viewer isolates the corresponding departure floor and shows the other mapped bays there. Tap a neighboring pin to change the selection. Clear the trip to return to the directory. Open **From JR** for the [Yaesu access map](https://bt-tokyoyaesu.com/en/accessmap-a-en/) or [Busta access map](https://shinjuku-busterminal.co.jp/en/access/), plus operator departure links. These outlines and pins do not establish pedestrian routes through a terminal. Signed floors can differ from OSM level numbers.

## Street approaches

In Shibuya, **West plaza N** and **West plaza S** cover the blocks near bays 0–6 and 21–26. Some bus islands differ from the 2023 road model. Use the pin to open operator details and check current signs before crossing.

At Shibuya, in **3D** or **Top**, use **Zoom to** to inspect the east bays, Meiji-dori, exits B2 and B3, bays 71 and 72 or the Scramble area. The close views cut through buildings 5 m above each camera target. Choose **Overview** to restore the skyline. Rust marks local buses, purple marks highway buses and teal marks exits. When adjacent pins crowd one another, short lines connect displaced labels to their original positions. Select a pin to see its transfer details. Exits B2 and B3 and bays 52, 53, 56, 58, 71 and 72 also offer **Street detail** from a trip.

Tokyo has Yaesu and Marunouchi viewpoints, including the surface JR coach bays. In Shinjuku, inspect the east plaza, P and R exits, or west bus areas. Search the directory to locate the elevated Busta coach bays and underground Yaesu terminals.

The Shibuya, Tokyo and Shinjuku models use 13, 13 and 11 layers of PLATEAU 2023 LoD3 roads and street furniture respectively. They include sidewalks, crossings, tactile paving, barriers, traffic lights, bus structures and underground entrances. Coverage varies by street, with most furniture on the east side. Pins use independent OSM coordinates and can be offset from structures. Neither a structure nor a painted crossing establishes a current route. If the street model fails to load, the city falls back to schematic OSM streets.

## Shibuya underground

Choose **Interior** or open `#underground` to inspect the B1–B3 concourse model. The five camera positions describe parts of the model. Use **Top** to see the floor projection over GSI. Rust indicates modeled doors and teal indicates fixtures. Colors are illustrative. The model is adapted from the Tokyo Metropolitan Government / PLATEAU 2023 Shibuya underground building, tile 53393596. It retains the source EPSG:6697 heights. These differ from both the west passage's ellipsoidal heights and the diagram floors. There is no assumed connection to the routing graph.

## Tokyo and Shinjuku underground

Open **Interior** from the selected district or use `#tokyo-underground` for Tokyo's Yaesu-side B1 passages and `#shinjuku-underground` for the network north of Shinjuku Station. Each cutaway has five viewpoints. **Top** shows the north-up floor projection on GSI tiles. Viewpoint names describe areas of the model. These partial PLATEAU 2023 models cannot confirm access to train platforms, coach terminals or individual doors.

The importer reads Tokyo tile 53394611 from the Chiyoda dataset and Shinjuku tile 53394536 from Shinjuku. Each model groups the LoD4 surfaces by feature type across the building. This includes Shinjuku's surfaces stored separately from room solids.

## Shibuya west passage

Choose **West passage** or open `#west-passage`. Inspect the stairs, corridor, incline and landing via **Zoom to**, enable **West shell** in **Layers** or use **Top** to see the floor projection on GSI. Adapted from [MLIT PLATEAU UC24-13-02 / JR East Consultants](https://www.geospatial.jp/ckan/dataset/plateau-uc24-13/resource/8e5c37d1-4749-416d-988a-4d15f0fb926c). The LoD4 geometry reflects December 2024. Colors and section names are interpretive. It provides no verified entry points for routing.

Prebuild verifies the source ZIP against the archive hash in the spatial audit, decodes the 40 finest tiles and checks the transformed bounds. Set `SHIBUYA_WEST_ZIP` to a local copy to rebuild from the same archive. The passage retains ellipsoidal heights, separate from the diagram floors and display levels used for walking routes.

## Shibuya station diagram

**Floor guide** (`#station`) and **2D plan** (`#plan`) share selection IDs, floors and openings. The B2 concourse includes illustrative gates, columns, signs and tactile paving. The diagram has 20 selected exits with links to places. Solid lines denote direct connections. Dashed lines point toward destinations.

**Buildings** in the floor guide (`#diagram`) shows an architectural study of eight building envelopes with illustrative terraces, roofs and streets. Its geometry is independent of the geographic viewer. Unverified diagram exits can be opened without inventing map coordinates. Tokyo and Shinjuku link to their respective JR East floor plans.

## Run locally

Use Node.js 20 with npm, Python 3.10 or newer available as `python3`, and curl. The first build needs network access for public data. Blender is optional.

```sh
npm ci
npm test
npm run lint
npx tsc --noEmit
npm run build
npm run test:routes
npm run preview -- 3101
```

Open [the production preview](http://127.0.0.1:3101/transit-layout/). For hot reload use `npm run dev` and [localhost:3000](http://localhost:3000). The Pages workflow publishes the static `out/` directory from main. Model and transfer files are generated locally under ignored paths in `public/`. Only the selected district loads into the browser.

## Source data and display limits

The optional `test:routes` command uses the local extracts to check every exit against every non-exit record in its district. It reports connected pairs, the subset that excludes marked steps and escalators, and bus records without a route from any exit. These counts describe the map snapshot. They cannot verify physical access. Directional escalators appear in purple. Conveyors with unclear direction remain outside the routing graph. Crossings can be traversed but are excluded when estimating an approach to a stop. Pins marked for alighting remain available as meeting points.

- Adapted from Tokyo Metropolitan Government / Project PLATEAU 2023 CityGML for [Shibuya](https://www.geospatial.jp/ckan/dataset/plateau-13113-shibuya-ku-2023), [Chiyoda](https://www.geospatial.jp/ckan/dataset/plateau-13101-chiyoda-ku-2023) and [Shinjuku](https://www.geospatial.jp/ckan/dataset/plateau-13104-shinjuku-ku-2023). See [PLATEAU use terms](https://www.mlit.go.jp/plateau/site-policy/). The build requests compressed byte ranges from the archives, checks each extracted file against its SHA-256 digest and triangulates building surfaces. The three samples contain 489, 175 and 436 buildings. Footprint bounding-box centers must lie within 320 m east or west and 270 m north or south of each origin. All three districts use the building base elevations stored in `z0`. Colors, shadows and schematic road widths are illustrative.
- [GSI pale map tiles / 地理院タイル](https://maps.gsi.go.jp/development/ichiran.html) load live at zoom 17 in the districts and 18 in the passage locator. A tile outage leaves the geometry usable. Coordinates use Web Mercator relative to each origin, scaled by the cosine of its latitude. The web model uses X east, Y up and Z south.
- Map features © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The separate derived databases are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) from the transfer panel or the site's `{district}-mobility.json` files. Each includes the source date, origin and OSM IDs for point records. Fresh builds query Overpass around each station. For an existing checkout, set `REFRESH_OSM=1` to fetch again or set `TRANSIT_OSM_DIR` to a directory containing the three raw Overpass responses named `{district}-osm.json`.
- Transfer geometry uses OSM level tags with a display separation of 12 m. Unknown levels may appear at zero. Signs can differ from these indices. The local preview follows shared path nodes, splits gate approaches, excludes marked private or closed passages and respects mapped one-way stairs. Vertical changes add a 4 m per-level routing cost, excluded from the displayed horizontal distance. For unconnected surface stops, the nearest eligible path within 12 m may be used. A gap can contain an obstacle. Platform approaches require a path node inside a footprint at a matching mapped level. No walk is drawn between districts.
- Operator context includes [Tokyu bay assignments](https://transfer.navitime.biz/tokyubus/pc/diagram/BusAboardMap?stCode=00240084), [Haneda](https://www.tokyubus.co.jp/airport/de-shibuyamark.html), [Kusatsu](https://www.tokyubus.co.jp/highway/omnibus/high-shibuyakusatsu.html), [Mark City access](https://www.tokyubus.co.jp/airport/terminal/pdf/smc_guide_jp.pdf), [Toei Shibuya](https://www.kotsu.metro.tokyo.jp/bus/noriba/shibuya.html), [Tokyo Yaesu](https://bt-tokyoyaesu.com/howtoride/) and [Busta Shinjuku](https://www.jrbuskanto.co.jp/jwp/bus_stop/shinjuku_basta). Mark City bays share a terminal pin.

## Edit in Blender

After building, run the following command from the repository. Choose a new output file outside the checkout.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/blender-atlas.py -- shibuya ~/work/shibuya-study.blend
blender --background --factory-startup --python-exit-code 1 --python scripts/blender-atlas.py -- west ~/work/shibuya-west.blend
blender --background --factory-startup --python-exit-code 1 --python scripts/blender-atlas.py -- underground ~/work/shibuya-underground.blend
```

The first command opens Shibuya buildings at source elevations with a separate **PLATEAU | Streets** collection. Enable the OSM collections to inspect transfers at their illustrative levels. Keep the `elevated` property when exporting raised buildings so the viewer applies the height only once.

Blender's reversible **Paint separation** modifiers raise crossing paint by 75 mm and other markings and tactile lines by 12 mm for display. Turn them off before measuring source heights. The web viewer uses polygon offset. To check a saved district scene before editing, run `blender --background --factory-startup --python-exit-code 1 ~/work/shibuya-study.blend --python tests/blender-streets.py` with Blender 5.3.1.

The second command creates a separate editable LoD4 model with one collection per feature type. Floors and fixtures are visible on opening. Enable the wall, ceiling and shell collections in the Outliner to inspect the enclosure.

The third command opens the larger underground network as 12 meshes grouped by source room and feature type. It uses only the interior surfaces, with doors and windows extracted separately from walls. To edit Tokyo or Shinjuku passages, substitute `tokyo-underground` or `shinjuku-underground` for `underground` and choose a new filename.

Use `tokyo` or `shinjuku` for the other districts. The scene separates PLATEAU buildings, paths, platforms and facility markers. Blender uses X east, Y north and Z up. Hide the building collection to inspect underground layers. For a web override, export just the building meshes as GLB with custom properties, original `key` IDs and Y-up conversion. Set `SHIBUYA_GLB`, `TOKYO_GLB` or `SHINJUKU_GLB` to the export path when building. Pages regenerates models from source unless an override is supplied.

The [design notes](docs/spatial-recovery/explorer-rebuild.md), [destination register](docs/spatial-recovery/explorer-sources.md), [spatial audit](docs/spatial-recovery/audit.md), [source register](docs/spatial-recovery/source-register.json) and [release notes](CHANGELOG.md) document the earlier schematic work.
