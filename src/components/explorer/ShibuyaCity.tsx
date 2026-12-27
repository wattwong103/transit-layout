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
import { mountCity, type CityMode, type CityStatus } from "./shibuyaScene";
import { Guides, Trip, secondary, withGuide } from "./TransferGuide";
import type { ExplorerExit } from "@/types/explorer";

type Props = {
  initialHash: string;
  openWest: () => void;
  openUnderground: () => void;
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
  openWest,
  openUnderground,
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
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof mountCity>>();
  const [model, setModel] = useState<CityStatus>("loading");
  const [roads, setRoads] = useState<CityStatus>("loading");
  const [streetView, setStreetView] = useState<StreetView | null>(null);
  const [map, setMap] = useState<CityStatus>("loading");
  const [shared] = useState(() => readTrip(initialHash));
  const pending = useRef(shared);
  const [invalidLink, setInvalidLink] = useState(!!initialHash && !shared);
  const [mode, setMode] = useState<CityMode>(
    origin || initialHash ? "transfer" : "3d",
  );
  const [place, setPlace] = useState<Landmark | null>(initialPlace);
  const [opacity, setOpacity] = useState(100);
  const [labels, setLabels] = useState(true);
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
  const street = mode === "3d" || mode === "top";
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
  }, [area, permalink, invalidLink, street]);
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
    () => terminalGroup(stopList, origin || street ? null : to),
    [origin, street, stopList, to],
  );
  const departureFloor = bays[0]?.levels[0];
  const suggestions = useMemo(
    () =>
      net &&
      to &&
      !origin &&
      !street &&
      ["bus", "coach", "taxi", "car", "bike", "platform"].includes(to.kind)
        ? exitOptions(net, stopList, to, avoidStairs).slice(0, 3)
        : undefined,
    [net, to, origin, street, stopList, avoidStairs],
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
  const markers = useMemo(
    () =>
      streetView
        ? streetPins(streetView, stopList, to)
        : bays.length
          ? bays
          : split && startPin && endPin
            ? [startPin, endPin]
            : [
                to,
                from,
                ...results.filter((s) => s.id !== from?.id && s.id !== to?.id),
              ].filter((s): s is Stop => !!s),
    [from, to, results, streetView, stopList, bays, split, startPin, endPin],
  );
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
          setPlace(p);
        },
        setRoads,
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
  const selectedArea =
    endPin?.kind === "platform"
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
    if (street) scene.current?.locate(null, null);
    else
      scene.current?.locate(
        startPin,
        endPin,
        points,
        !!section,
        departureFloor !== undefined,
      );
    scene.current?.show(mode, place, streetView);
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
    street,
  ]);
  useEffect(() => {
    scene.current?.layer(
      net,
      departureFloor ?? level,
      walk,
      street,
      selectedArea,
    );
  }, [net, level, walk, street, attempt, selectedArea, departureFloor]);
  useEffect(() => {
    scene.current?.setOpacity(opacity / 100);
  }, [opacity, attempt]);
  useEffect(() => {
    scene.current?.refreshMarkers();
  }, [markers, street, labels, model, attempt, section, streetView, roads]);

  function clear() {
    pending.current = null;
    setInvalidLink(false);
    setStreetView(null);
    setFrom(null);
    setTo(null);
    setPlace(null);
    setLevel(null);
  }
  function switchMode(next: CityMode) {
    closePanel();
    if (next === "transfer" || next === "map") setStreetView(null);
    if (next === "3d" || next === "top") {
      pending.current = null;
      setInvalidLink(false);
      if (streetView) {
        setMode(next);
        return;
      }
      setFrom(null);
      setTo(null);
      setLevel(null);
    } else setPlace(null);
    setMode(next);
  }
  function reset() {
    clear();
    setOpacity(100);
    setLabels(true);
    setQuery("");
    setFilter("exit");
    closePanel();
    scene.current?.locate(null, null);
    scene.current?.show(mode, null);
  }
  function choose(p: Landmark | null) {
    setStreetView(null);
    closePanel();
    setPlace(p);
    if (p === place) scene.current?.show(mode, p);
  }
  function inspectStreet(view: StreetView | null) {
    closePanel();
    setStreetView(view);
    setPlace(null);
    if (!street) setMode("3d");
  }
  function select(stop: Stop) {
    setInvalidLink(false);
    if (stop.id === from?.id) return;
    if (origin) setLevel(null);
    setTo(stop);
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
          setTo(null);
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
  return (
    <div className="explorer-workspace city-workspace">
      <aside
        className={"explorer-sidebar " + (panelOpen ? "is-open" : "")}
        aria-label={district.name + " guide"}
      >
        <div className="sidebar-intro">
          <span className="eyebrow">TOKYO　 /　 {district.ja}駅</span>
          <h1>{district.name} Station</h1>
        </div>
        {street ? (
          <>
            <button
              className="city-station"
              onClick={() => switchMode("transfer")}
            >
              Find exits &amp; transfers <span>→</span>
            </button>
            <button className="west-link" onClick={openUnderground}>
              Underground{" "}
              <span>
                {
                  { shibuya: "B1–B3", tokyo: "Yaesu B1", shinjuku: "North" }[
                    area
                  ]
                }{" "}
                cutaway →
              </span>
            </button>
            {area === "shibuya" && (
              <button className="west-link" onClick={openWest}>
                West passage <span>3D cutaway →</span>
              </button>
            )}
            <h2 className="city-list-title">Landmarks</h2>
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
            {area === "shibuya" && (
              <button className="diagram-link" onClick={() => openStation()}>
                Explore the station diagram →
              </button>
            )}
            <Guides area={area} />
            <details className="map-notes">
              <summary>
                About this model <span>＋</span>
              </summary>
              <p>
                PLATEAU 2023 CityGML buildings use level of detail 2 with
                illustrative colors. LoD3 streets and buildings use source
                elevations. Street details vary by district. Numbered pins use
                independent OSM locations and can differ from the 2023
                structures.
              </p>
              <p>For current routes and access, follow operator signs.</p>
            </details>
          </>
        ) : (
          <>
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
          </>
        )}
      </aside>
      <section
        className="city-stage"
        aria-label={"Interactive " + district.name + " district"}
      >
        <div className="city-toolbar">
          <div role="group" aria-label="District view">
            {(["3d", "top", "transfer", "map"] as const).map((m, i) => (
              <button
                key={m}
                aria-pressed={mode === m}
                onClick={() => switchMode(m)}
              >
                {["3D city", "Top", "Transfers", "Map"][i]}
              </button>
            ))}
          </div>
          <button
            className="city-reset"
            aria-label="Reset district view"
            onClick={reset}
          >
            ↺ <span>Reset</span>
          </button>
        </div>
        {!street && (
          <div className="map-filters">
            {filters}
            <button onClick={openPanel}>Search</button>
          </div>
        )}
        <div className="city-viewport">
          <canvas
            key={attempt}
            ref={canvas}
            aria-label={
              district.name +
              " on the GSI map. Drag to orbit and zoom to inspect."
            }
          />
          <div hidden={!labels || !street || !!streetView || model !== "ready"}>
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
          {((streetView && labels) || (!street && !section)) &&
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
                  if (streetView) switchMode("transfer");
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
        {(street ? model === "loading" : !net && !failed) && (
          <div className="city-message" role="status">
            Loading {district.name}…
          </div>
        )}
        {((model === "error" && (street || !scene.current)) ||
          (!street && failed)) && (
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
          {street && !place && !streetView && (
            <div className="mobile-cutaways">
              <button
                className="west-link mobile-west"
                onClick={openUnderground}
              >
                Underground ↗
              </button>
              {area === "shibuya" && (
                <button className="west-link mobile-west" onClick={openWest}>
                  West passage ↗
                </button>
              )}
            </div>
          )}
          {street && model === "ready" && (
            <>
              {roads === "ready" && (
                <div className="city-options">
                  <label>
                    Street view
                    <select
                      aria-label="Street detail"
                      value={streetView?.id ?? ""}
                      onChange={(e) =>
                        inspectStreet(
                          streetViews.find((v) => v.id === e.target.value) ??
                            null,
                        )
                      }
                    >
                      <option value="">Overview</option>
                      {streetViews.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  {streetView && to && (
                    <button onClick={() => switchMode("transfer")}>
                      Back to trip
                    </button>
                  )}
                </div>
              )}
              <div className="city-options">
                <label>
                  {streetView ? "Cutaway" : "Buildings"}
                  <input
                    type="range"
                    aria-label="Building opacity"
                    min="10"
                    max="100"
                    step="5"
                    value={opacity}
                    onChange={(e) => setOpacity(Number(e.target.value))}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={labels}
                    onChange={(e) => setLabels(e.target.checked)}
                  />
                  Labels
                </label>
              </div>
            </>
          )}
          {!street &&
            (origin || to ? (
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
                remote={
                  origin && !from ? districts[origin.area].name : undefined
                }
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
            ) : (
              <div
                className="legend"
                title="Mapped paths, stairs, tracks and platform surfaces"
              >
                <span>Walk</span>
                <span>Stairs</span>
                <span>Rail</span>
                <span>Platform</span>
              </div>
            ))}
        </div>
        <footer className="city-footer">
          <span role="status">
            {streetView?.id.startsWith("plaza-")
              ? "Older roads · Check bay signs"
              : departureFloor !== undefined
                ? "Bay layout · " + to?.signed + " only"
                : map === "error"
                  ? "GSI tiles unavailable"
                  : map === "loading"
                    ? "Loading GSI map…"
                    : street
                      ? roads === "ready"
                        ? district.buildings + " buildings · LoD3 streets"
                        : roads === "error"
                          ? "Street detail unavailable"
                          : "Loading streets…"
                      : mode === "map"
                        ? "North up · Check signs"
                        : "Levels separated for clarity"}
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
