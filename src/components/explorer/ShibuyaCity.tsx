"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import districts from "@/data/districts.json";
import { explorerData } from "@/data/explorer";
import { terminalGroup } from "@/lib/boarding";
import { canDrive, nearbyParking } from "@/lib/road";
import { readTrip, resolveStop, tripHash } from "@/lib/trip";
import {
  districtStreets,
  streetViewFor,
  streetPins,
  type StreetView,
} from "@/lib/streets";
import {
  base,
  places,
  stationLink,
  type Area,
  type Landmark,
} from "@/lib/shibuya";
import {
  filterStops,
  gatePreview,
  type GatePreview,
  exitOptions,
  departureTitle,
  approach,
  type Endpoint,
  walkFrom,
  kinds,
  title,
  type Filter,
  type Network,
  type Stop,
  type WalkSection,
} from "@/lib/mobility";
import {
  interiorShortcut,
  zoomTarget,
  initialLayers,
  type Interior,
  type Layer,
} from "../../lib/layers";
import { passageParts, undergroundViews } from "../../lib/west";
import LayerControls from "./LayerControls";
import {
  mountCity,
  type InsideFocus,
  type CityMode,
  type CityStatus,
} from "./shibuyaScene";
import { Guides, Trip, secondary, withGuide } from "./TransferGuide";
import type { ExplorerExit } from "@/types/explorer";

type Props = {
  initialHash: string;
  initialInterior: Interior | null;
  origin: Endpoint | null;
  arrival: Endpoint | null;
  setOrigin: (value: Endpoint | null) => void;
  setArrival: (value: Endpoint | null) => void;
  reverse: () => void;
  area: Area;
  initialPlace: Landmark | null;
  panelOpen: boolean;
  closePanel: () => void;
  openPanel: () => void;
  openStation: (exit?: ExplorerExit) => void;
};

export default function ShibuyaCity({
  initialHash,
  initialInterior,
  area,
  origin,
  arrival,
  setOrigin,
  setArrival,
  reverse,
  initialPlace,
  panelOpen,
  closePanel,
  openPanel,
  openStation,
}: Props) {
  const district = districts[area];
  const streetViews = districtStreets[area];
  const dataUrl = base + area + "-mobility.json";
  const directory = useRef<HTMLElement>(null);
  const [wide, setWide] = useState(false);
  const [minimized, setMinimized] = useState(false);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 981px)");
    const update = () => setWide(desktop.matches);
    update();
    desktop.addEventListener("change", update);
    return () => desktop.removeEventListener("change", update);
  }, []);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof mountCity>>();
  const [model, setModel] = useState<CityStatus>("loading");
  const [roads, setRoads] = useState<CityStatus>("loading");
  const [streetView, setStreetView] = useState<StreetView | null>(null);
  const [map, setMap] = useState<CityStatus>("loading");
  const [shared] = useState(() => readTrip(initialHash));
  const pending = useRef(shared);
  const [invalidLink, setInvalidLink] = useState(!!initialHash && !shared);
  const [mode, setMode] = useState<CityMode>("3d");
  const [place, setPlace] = useState<Landmark | null>(initialPlace);
  const [layers, setLayers] = useState(() => initialLayers(initialInterior));
  const [inside, setInside] = useState<InsideFocus | null>(() =>
    initialInterior ? { kind: initialInterior } : null,
  );
  const [assets, setAssets] = useState<Partial<Record<Interior, CityStatus>>>(
    {},
  );
  const [manualOpacity, setOpacity] = useState<number | null>(null);
  const cutaway = layers.underground || layers.west || layers.shell;
  const opacity =
    manualOpacity ??
    (streetView
      ? 100
      : cutaway
        ? 5
        : origin ||
            arrival ||
            layers.walks ||
            layers.rail ||
            layers.platforms ||
            layers.halls ||
            layers.stairs ||
            layers.facilities
          ? 10
          : 100);
  const interiorStatus = [
    layers.underground && assets.underground,
    (layers.west || layers.shell) && assets.west,
  ];
  function toggle(key: Layer) {
    setLayers((old) => ({
      ...old,
      [key]: !old[key],
    }));
  }
  function focusInterior(value: InsideFocus) {
    setStreetView(null);
    setPlace(null);
    setLayers((old) => ({ ...old, [value.kind]: true }));
    setInside(value);
  }
  const [attempt, retry] = useState(0);
  const [net, setNet] = useState<Network | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>("exit");
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<number | null>(null);
  const [connectedOnly, setConnectedOnly] = useState(false);
  const [avoidStairs, setAvoidStairs] = useState(shared?.avoidStairs ?? false);
  const from = approach(area, origin);
  const to = approach(area, arrival);
  const bayView = streetViewFor(area, to);
  function setFrom(stop: Stop | null) {
    setOrigin(stop ? { area, stop } : null);
  }
  function setTo(stop: Stop | null) {
    setArrival(stop ? { area, stop } : null);
  }
  const link = place && stationLink(explorerData, place);

  const permalink =
    arrival && to ? tripHash(arrival, origin, avoidStairs) : null;
  const lastLink = useRef(initialHash);
  useEffect(() => {
    if (invalidLink) return;
    if (
      permalink ||
      (lastLink.current &&
        lastLink.current === window.location.hash &&
        !pending.current)
    ) {
      window.history.replaceState(null, "", permalink ?? "#" + area);
      lastLink.current = permalink ?? "";
    }
  }, [area, permalink, invalidLink]);
  const stopList = useMemo(() => net?.stops.map(withGuide) ?? [], [net]);
  const parking = useMemo(
    () =>
      to && !canDrive(to)
        ? nearbyParking(stopList, to)
            .filter((s) => s.id !== from?.id)
            .slice(0, 3)
        : [],
    [to, stopList, from],
  );
  const bays = useMemo(
    () => terminalGroup(stopList, origin ? null : to),
    [origin, stopList, to],
  );
  const departureFloor = bays[0]?.levels[0];
  const suggestions = useMemo(
    () =>
      net &&
      to &&
      !origin &&
      ["bus", "coach", "taxi", "car", "bike", "platform"].includes(to.kind)
        ? exitOptions(net, stopList, to, avoidStairs).slice(0, 3)
        : undefined,
    [net, to, origin, stopList, avoidStairs],
  );
  const walks = useMemo(
    () => (net && from ? walkFrom(net, from, avoidStairs) : null),
    [net, from, avoidStairs],
  );
  const results = useMemo(() => {
    const list = filterStops(stopList, filter, query, level);
    return walks && connectedOnly
      ? list.filter((s) => walks.distance(s) !== null)
      : list;
  }, [stopList, filter, query, level, walks, connectedOnly]);
  const levels = useMemo(
    () =>
      Array.from(
        new Set(
          stopList
            .flatMap((s) => s.levels)
            .concat(net?.nodes.map((p) => p[2]).filter(Number.isInteger) ?? []),
        ),
      ).sort((a, b) => b - a),
    [stopList, net],
  );
  const direct = useMemo(
    () => (walks && to ? walks.route(to) : null),
    [walks, to],
  );
  const split = useMemo(
    () =>
      net && from && to && walks && !direct
        ? gatePreview(net, from, to, avoidStairs, walks)
        : null,
    [net, from, to, walks, direct, avoidStairs],
  );
  const [afterGate, setAfterGate] = useState<GatePreview | null>(null);
  const second = !!split && afterGate === split;
  const walk = split ? (second ? split.after : split.before) : direct;
  const startPin = second ? split.gate : from;
  const endPin = split && !second ? split.gate : to;
  const markers = useMemo(() => {
    if (streetView)
      return layers.pins ? streetPins(streetView, stopList, to) : [];
    if (bays.length) return layers.pins ? bays : [];
    const pins = layers.pins
      ? [endPin, startPin].filter((s): s is Stop => !!s)
      : [];
    if (layers.results)
      pins.push(
        ...results.filter((s) => s.id !== startPin?.id && s.id !== endPin?.id),
      );
    return pins;
  }, [
    streetView,
    stopList,
    to,
    bays,
    endPin,
    startPin,
    layers.results,
    layers.pins,
    results,
  ]);
  const [focused, setFocused] = useState<WalkSection | null>(null);
  const section = focused && walk?.sections.includes(focused) ? focused : null;
  const exit =
    area === "shibuya" &&
    to?.kind === "exit" &&
    explorerData.exits.find((e) => e.code === to.ref.replace(/[abc]$/, ""));
  const diagramOnly =
    !(walks && connectedOnly) &&
    area === "shibuya" &&
    net &&
    (filter === "exit" || filter === "all") &&
    level === null
      ? explorerData.exits.filter(
          (e) =>
            !stopList.some(
              (s) =>
                s.kind === "exit" && s.ref.replace(/[abc]$/, "") === e.code,
            ) &&
            ("exit " + e.code + " " + e.name)
              .toLowerCase()
              .includes(query.normalize("NFKC").trim().toLowerCase()),
        )
      : [];

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    async function load(url: string): Promise<Network> {
      const r = await fetch(url, { signal: controller.signal });
      if (!r.ok) throw Error("Missing transfer data");
      return r.json();
    }
    const trip = pending.current;
    const remote =
      trip?.from && trip.from.area !== area ? trip.from.area : null;
    Promise.all([
      load(dataUrl),
      remote ? load(base + remote + "-mobility.json") : null,
    ])
      .then(([data, other]) => {
        if (controller.signal.aborted) return;
        setNet(data);
        if (trip && pending.current === trip) {
          pending.current = null;
          const stops = data.stops.map(withGuide);
          const end = resolveStop(trip.to, stops);
          const start = trip.from
            ? resolveStop(trip.from, other?.stops.map(withGuide) ?? stops)
            : null;
          if (!end || (trip.from && !start)) {
            setInvalidLink(true);
            return;
          }
          setOrigin(start);
          setArrival(end);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [attempt, dataUrl, area, setOrigin, setArrival]);
  useEffect(() => {
    setModel("loading");
    setRoads("loading");
    setMap("loading");
    try {
      scene.current = mountCity(
        canvas.current!,
        area,
        setModel,
        setMap,
        (p) => {
          setStreetView(null);
          setInside(null);
          setPlace(p);
        },
        setRoads,
        (kind, status) => setAssets((old) => ({ ...old, [kind]: status })),
        focusInterior,
      );
    } catch {
      setModel("error");
      setMap("error");
    }
    return () => {
      scene.current?.dispose();
      scene.current = undefined;
    };
  }, [area, attempt]);
  const selectedArea = walk
    ? undefined
    : endPin?.kind === "platform"
      ? endPin.id
      : startPin?.kind === "platform"
        ? startPin.id
        : (endPin?.plaza ?? startPin?.plaza);
  useEffect(() => {
    const points =
      net && walk ? (section ?? walk).path.map((i) => net.nodes[i]) : [];
    if (net && selectedArea && !section) {
      for (const [, shape, id] of net.areas)
        if (id === selectedArea) points.push(...shape);
    }
    if (departureFloor !== undefined) {
      for (const bay of bays) points.push([bay.x, bay.z, departureFloor]);
    }
    if (streetView || inside || place) scene.current?.locate(null, null);
    else
      scene.current?.locate(
        startPin,
        endPin,
        points,
        !!section,
        departureFloor !== undefined,
      );
    scene.current?.show(mode, place, streetView, inside);
  }, [
    mode,
    place,
    attempt,
    startPin,
    endPin,
    walk,
    net,
    section,
    selectedArea,
    departureFloor,
    bays,
    streetView,
    inside,
  ]);
  useEffect(() => {
    scene.current?.layer(net, departureFloor ?? level, walk, selectedArea);
  }, [net, level, walk, attempt, selectedArea, departureFloor]);
  useEffect(() => {
    scene.current?.setLayers(layers, opacity / 100);
  }, [layers, opacity, attempt]);
  useEffect(() => {
    scene.current?.refreshMarkers();
  }, [markers, layers, model, attempt, section, streetView, roads]);

  useEffect(() => {
    setMinimized(false);
    if (wide && (origin || to) && directory.current)
      directory.current.scrollTop = 0;
  }, [origin, to, wide, section]);
  function clear() {
    pending.current = null;
    setInvalidLink(false);
    setStreetView(null);
    setFrom(null);
    setTo(null);
    setPlace(null);
    setLevel(null);
  }
  function reset() {
    setStreetView(null);
    setInside(null);
    setPlace(null);
    setFocused(null);
    closePanel();
    scene.current?.show(mode, null);
  }
  function restore() {
    setLayers(initialLayers(null));
    setOpacity(null);
    setInside(null);
    setStreetView(null);
  }
  useEffect(() => {
    if (initialPlace) {
      setStreetView(null);
      setInside(null);
      setPlace(initialPlace);
    }
  }, [initialPlace]);
  function choose(p: Landmark | null) {
    setStreetView(null);
    closePanel();
    setInside(null);
    setPlace(p);
    if (p === place) scene.current?.show(mode, p);
  }
  function inspectStreet(view: StreetView | null) {
    closePanel();
    setStreetView(view);
    setPlace(null);
    setInside(null);
    if (view) setLayers((old) => ({ ...old, streets: true }));
  }
  function select(stop: Stop) {
    setInvalidLink(false);
    if (stop.id === from?.id) return;
    setStreetView(null);
    setPlace(null);
    setInside(null);
    if (origin) setLevel(null);
    setTo(stop);
    setFocused(null);
    setMinimized(false);
    closePanel();
    if (stop === to) scene.current?.show(mode, null);
  }
  function begin() {
    setConnectedOnly(false);
    setAvoidStairs(false);
    setFrom(to);
    setTo(null);
    setQuery("");
    setFilter("bus");
    setLevel(null);
    openPanel();
  }
  function jump(value: string) {
    const target = zoomTarget(value);
    if (target && "kind" in target) focusInterior(target);
    else
      inspectStreet(streetViews.find((v) => v.id === target?.street) ?? null);
  }
  const filters = (
    <div className="transit-filters">
      <select
        value={filter}
        aria-label="Transport type"
        onChange={(e) => {
          setFilter(e.target.value as Filter);
          setQuery("");
        }}
      >
        <option value="all">All places</option>
        {Object.entries(kinds).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
      <select
        value={level ?? "all"}
        aria-label="Mapped level"
        onChange={(e) => {
          setLevel(e.target.value === "all" ? null : Number(e.target.value));
        }}
      >
        <option value="all">All levels</option>
        {levels.map((l) => (
          <option key={l} value={l}>
            Level {l}
          </option>
        ))}
      </select>
    </div>
  );
  const tripCard = !place && !inside && !streetView && (origin || to) && (
    <div className="trip-wrap">
      <button
        className="trip-toggle"
        aria-expanded={!minimized}
        onClick={() => setMinimized(!minimized)}
      >
        {minimized ? "Show trip details ▴" : "Hide trip details ▾"}
      </button>
      {!minimized && (
        <Trip
          key={to?.id}
          permalink={permalink}
          parking={parking}
          showParking={(s) => {
            setLevel(null);
            select(s);
          }}
          split={split}
          showAfterGate={(after) => {
            setFocused(null);
            setAfterGate(after ? split : null);
          }}
          suggestions={suggestions}
          startAt={(s) => {
            setLevel(null);
            setFrom(s);
            closePanel();
          }}
          streetDetail={
            bayView && roads === "ready"
              ? () => inspectStreet(bayView)
              : undefined
          }
          from={origin?.stop ?? null}
          remote={origin && !from ? districts[origin.area].name : undefined}
          to={to}
          walk={walk}
          section={section}
          inspect={setFocused}
          avoidStairs={avoidStairs}
          toggleStairs={() => setAvoidStairs((v) => !v)}
          begin={begin}
          clear={clear}
          swap={reverse}
          choose={openPanel}
          diagram={exit ? () => openStation(exit) : undefined}
        />
      )}
    </div>
  );
  return (
    <div className="explorer-workspace city-workspace">
      <aside
        ref={directory}
        className={"explorer-sidebar " + (panelOpen ? "is-open" : "")}
        aria-label={district.name + " guide"}
      >
        <div className="sidebar-intro">
          <span className="eyebrow">TOKYO　 /　 {district.ja}駅</span>
          <h1>{district.name} Station</h1>
        </div>
        {wide && tripCard}
        <div className="search-directory">
          <label htmlFor="transfer-search">
            {origin
              ? "From " +
                districts[origin.area].name +
                " · " +
                departureTitle(origin.stop) +
                " · Choose destination"
              : "Find a stop, exit or platform"}
          </label>
          <input
            id="transfer-search"
            type="search"
            value={query}
            placeholder={
              area === "shibuya"
                ? "Try Shimbashi, Bay 51 or A8"
                : "Search by name, number or route"
            }
            onChange={(e) => {
              setQuery(e.target.value);
              if (!query) setFilter("all");
            }}
          />
          {filters}
          {walks && (
            <div className="walk-options">
              <label>
                <input
                  type="checkbox"
                  checked={connectedOnly}
                  onChange={(e) => setConnectedOnly(e.target.checked)}
                />
                Continuous walks only
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={avoidStairs}
                  onChange={(e) => setAvoidStairs(e.target.checked)}
                />
                Skip stairs &amp; escalators
              </label>
              <small>
                Mapped paths only. Gaps and other barriers may remain.
              </small>
            </div>
          )}
        </div>
        <label className="search-pins">
          <input
            type="checkbox"
            checked={layers.results}
            onChange={() => toggle("results")}
          />{" "}
          Show results on map
        </label>
        <details className="directory-fold">
          <summary>Landmarks · {places[area].length}</summary>
          {places[area].map((p, i) => {
            const route = stationLink(explorerData, p);
            return (
              <button
                key={p.id}
                className="place-row"
                aria-pressed={place === p}
                onClick={() => choose(p)}
              >
                <span className="place-number">0{i + 1}</span>
                <span className="place-info">
                  <strong>{p.name}</strong>
                  <small lang="ja">{p.ja}</small>
                </span>
                {route ? (
                  <span className="exit-chip">{route.exit.code}</span>
                ) : (
                  <span className="row-arrow">↗</span>
                )}
              </button>
            );
          })}
        </details>
        <details className="directory-fold">
          <summary>Operator maps &amp; data</summary>
          <Guides area={area} />
          <p className="data-note">
            Mapped levels can differ from floor signs. Confirm bays, gates and
            access with the operator.{" "}
            {area === "shibuya" &&
              "Selected bus destinations from Dec 2026 guides. "}
            <a href={dataUrl} download>
              OSM data · {net?.date} · ODbL
            </a>
          </p>
        </details>
        <div className="result-total">
          {results.length} mapped places
          {diagramOnly.length > 0 &&
            " · " + diagramOnly.length + " diagram only"}
        </div>
        {diagramOnly.map((e) => (
          <button
            className="place-row result"
            key={e.id}
            onClick={() => openStation(e)}
          >
            <span className="place-info">
              <strong>
                Exit {e.code} · {e.name}
              </strong>
              <small>Diagram only · Position unverified</small>
            </span>
            <span>→</span>
          </button>
        ))}
        {results.map((s) => (
          <button
            key={s.id}
            className="place-row result"
            data-kind={s.kind}
            disabled={from?.id === s.id}
            aria-pressed={s.id === to?.id}
            onClick={() => select(s)}
          >
            <span className="kind-dot" />
            <span className="place-info">
              <strong>{title(s)}</strong>
              <small>{secondary(s)}</small>
              {walks && from?.id !== s.id && (
                <span className="walk-distance">
                  {walks.distance(s) === null
                    ? "No continuous walk"
                    : `~${walks.distance(s)} m mapped`}
                </span>
              )}
            </span>
            <span className="row-arrow">↗</span>
          </button>
        ))}
        {!results.length && net && (
          <button
            className="diagram-link"
            onClick={() => {
              setQuery("");
              setFilter("all");
              setLevel(null);
              setConnectedOnly(false);
            }}
          >
            Clear filters
          </button>
        )}
      </aside>
      <section
        className={
          "city-stage" + (cutaway || origin || to ? " is-focused" : "")
        }
        aria-label={"Interactive " + district.name + " district"}
      >
        <div className="city-toolbar">
          <div role="group" aria-label="Camera">
            <button aria-pressed={mode === "3d"} onClick={() => setMode("3d")}>
              3D
            </button>
            <button
              aria-pressed={mode === "top"}
              onClick={() => setMode("top")}
            >
              Top
            </button>
          </div>
          <button
            className="interior-button"
            aria-pressed={layers[interiorShortcut(inside)]}
            onClick={() => toggle(interiorShortcut(inside))}
          >
            Interior
          </button>
          <LayerControls
            area={area}
            layers={layers}
            toggle={toggle}
            opacity={opacity}
            setOpacity={setOpacity}
            restore={restore}
          />
          <button
            className="city-reset"
            aria-label="Reset district view"
            onClick={reset}
          >
            ↺ <span>Reset</span>
          </button>
        </div>
        <div className="city-viewport">
          <canvas
            key={attempt}
            ref={canvas}
            aria-label={
              district.name +
              " on the GSI map. Drag to orbit and zoom to inspect."
            }
          />
          <div hidden={!layers.landmarks || !!streetView || model !== "ready"}>
            {places[area].map((p) => (
              <button
                key={p.id}
                className="city-pin"
                data-landmark={p.id}
                aria-pressed={place === p}
                onClick={() => choose(p)}
              >
                {p.name}
              </button>
            ))}
          </div>
          {!section &&
            markers.map((s) => (
              <button
                key={(streetView ? "street-" : "") + s.id}
                className="stop-pin"
                data-stop={s.id}
                data-kind={s.kind}
                data-x={s.x}
                data-z={s.z}
                data-l={
                  level !== null && s.levels.includes(level)
                    ? level
                    : s.levels.includes(0)
                      ? 0
                      : (s.levels[0] ?? 0)
                }
                data-ref={s.ref}
                data-endpoint={
                  s === startPin ? "A" : s === endPin ? "B" : undefined
                }
                aria-label={title(s) + " · " + secondary(s)}
                title={title(s) + " · " + secondary(s)}
                onClick={() => {
                  if (s === split?.gate) {
                    setAfterGate(second ? null : split);
                    return;
                  }
                  select(s);
                }}
              >
                {streetView
                  ? s.ref
                  : s === split?.gate
                    ? "Gate"
                    : s === from
                      ? "A"
                      : s === to && origin
                        ? "B"
                        : s.ref.replaceAll(";", "/") || "•"}
              </button>
            ))}
        </div>
        {(model === "loading" ||
          interiorStatus.includes("loading") ||
          (!net && !failed)) && (
          <div className="city-message" role="status">
            Loading {district.name}…
          </div>
        )}
        {(model === "error" || failed || interiorStatus.includes("error")) && (
          <div className="city-message" role="alert">
            This layer is unavailable.{" "}
            <button onClick={() => retry((v) => v + 1)}>Retry</button>
          </div>
        )}
        {invalidLink && (
          <div className="city-message" role="alert">
            This link is invalid or a stop has changed. Search for the current
            stop.
            <button
              onClick={() => {
                clear();
                openPanel();
              }}
            >
              Search
            </button>
          </div>
        )}
        <div className="city-controls">
          {place && (
            <div className="city-detail">
              <div>
                <strong>{place.name}</strong>
                <small>
                  {link
                    ? link.relationship === "direct"
                      ? "Direct station connection"
                      : "Exit toward this landmark"
                    : place.ja}
                </small>
              </div>
              {link && (
                <button
                  className="city-open-exit"
                  onClick={() => openStation(link.exit)}
                >
                  View {link.exit.code} · {link.exit.levelId} →
                </button>
              )}
              <button
                className="city-clear"
                aria-label="Clear landmark"
                onClick={() => choose(null)}
              >
                ×
              </button>
            </div>
          )}
          {!place && !section && (
            <div className="city-options jump-control">
              <label>
                Zoom to
                <select
                  aria-label="Zoom to"
                  value={
                    inside
                      ? inside.kind + (inside.id ? "/" + inside.id : "")
                      : streetView
                        ? "street/" + streetView.id
                        : ""
                  }
                  onChange={(e) => jump(e.target.value)}
                >
                  <option value="">{origin || to ? "Trip" : "Overview"}</option>
                  <optgroup label="Interior">
                    <option value="underground">Full concourse</option>
                    {undergroundViews[area].map((v) => (
                      <option key={v.id} value={"underground/" + v.id}>
                        {v.name}
                      </option>
                    ))}
                    {area === "shibuya" && (
                      <>
                        <option value="west">West passage</option>
                        {passageParts.map((v) => (
                          <option key={v.id} value={"west/" + v.id}>
                            {v.name}
                          </option>
                        ))}
                      </>
                    )}
                  </optgroup>
                  <optgroup label="Streets">
                    {streetViews.map((v) => (
                      <option key={v.id} value={"street/" + v.id}>
                        {v.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>
              {(inside || streetView) && (
                <button onClick={reset}>
                  {origin || to ? "Back to trip" : "Overview"}
                </button>
              )}
            </div>
          )}
          {!wide && tripCard}
        </div>
        <footer className="city-footer">
          <span role="status">
            {streetView?.id.startsWith("plaza-")
              ? "Older roads · Check bay signs"
              : departureFloor !== undefined
                ? "Bay layout · " + to?.signed + " only"
                : layers.map && map === "error"
                  ? "GSI tiles unavailable"
                  : cutaway
                    ? "PLATEAU cutaway · Heights differ"
                    : origin || to || layers.walks || layers.rail
                      ? "Illustrative levels · Check signs"
                      : layers.streets && roads === "error"
                        ? "Street detail unavailable"
                        : layers.buildings
                          ? district.buildings + " buildings · PLATEAU 2023"
                          : district.name + " Station"}
          </span>
          <span>
            <a
              href={
                "https://www.geospatial.jp/ckan/dataset/plateau-" +
                district.source +
                "-2023"
              }
              rel="noopener noreferrer"
              target="_blank"
            >
              Tokyo / PLATEAU 2023
            </a>{" "}
            ·{" "}
            <a
              href="https://maps.gsi.go.jp/development/ichiran.html"
              rel="noopener noreferrer"
              target="_blank"
            >
              GSI 地理院タイル
            </a>{" "}
            ·{" "}
            <a
              href="https://www.openstreetmap.org/copyright"
              rel="noopener noreferrer"
              target="_blank"
            >
              © OpenStreetMap contributors
            </a>
          </span>
        </footer>
      </section>
    </div>
  );
}
