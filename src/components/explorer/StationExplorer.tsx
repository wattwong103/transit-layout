"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { explorerData as data } from "@/data/explorer";
import { getSelection } from "@/lib/explorer";
import districts from "@/data/districts.json";
import type { Endpoint } from "@/lib/mobility";
import { readTrip } from "@/lib/trip";
import { districtLandmarks, type Area, type Landmark } from "@/lib/shibuya";
import type { Interior } from "../../lib/layers";
import { undergroundHash } from "@/lib/west";
import type {
  ContextMode,
  ExplorerLevelId,
  ExplorerExit,
} from "@/types/explorer";
import Explorer2D from "./Explorer2D";

const ShibuyaCity = dynamic(() => import("./ShibuyaCity"), {
  ssr: false,
  loading: () => (
    <div role="status" className="scene-loading">
      Preparing the district…
    </div>
  ),
});
type View = "city" | "3d" | "2d";
const Explorer3D = dynamic(() => import("./Explorer3D"), {
  ssr: false,
  loading: () => (
    <div className="scene-loading">
      <span />
      Preparing the station model…
    </div>
  ),
});
function SearchIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="8.5" cy="8.5" r="5.5" />
      <path d="m13 13 4 4" />
    </svg>
  );
}
function CubeIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="m10 2 7 4v8l-7 4-7-4V6l7-4ZM3 6l7 4 7-4M10 10v8" />
    </svg>
  );
}

export default function StationExplorer() {
  const [area, setArea] = useState<Area>("shibuya");
  const [origin, setOrigin] = useState<Endpoint | null>(null);
  const [arrival, setArrival] = useState<Endpoint | null>(null);
  const [initialHash, setInitialHash] = useState("");
  const [cityKey, setCityKey] = useState(0);
  const [initialInterior, setInitialInterior] = useState<Interior | null>(null);
  const [view, setView] = useState<View>("city");
  const [cityPlace, setCityPlace] = useState<Landmark | null>(null);
  const [contextMode, setContextMode] = useState<ContextMode>("station");
  const [activeLevel, setActiveLevel] = useState<ExplorerLevelId | "all">(
    "all",
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [separation, setSeparation] = useState(22);
  const [showLabels, setShowLabels] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const [query, setQuery] = useState("");
  const [listTab, setListTab] = useState<"places" | "exits">("places");
  const [panelOpen, setPanelOpen] = useState(false);
  const districtView = view === "3d" && contextMode === "buildings";
  useEffect(() => {
    function openHash() {
      const hash = window.location.hash;
      const trip = readTrip(hash);
      setInitialHash(hash.startsWith("#trip?") ? hash : "");
      setArea(
        trip?.to.area ??
          (hash === "#tokyo" || hash === "#shinjuku"
            ? (hash.slice(1) as Area)
            : "shibuya"),
      );
      setView("city");
      setCityPlace(null);
      setOrigin(null);
      setArrival(null);
      setSelectedId(null);
      setActiveLevel("all");
      setContextMode("station");
      setPanelOpen(false);
      setResetKey((v) => v + 1);
      if (hash === "#station") setView("3d");
      setCityKey((v) => v + 1);
      setInitialInterior(hash === "#west-passage" ? "west" : null);
      for (const id of Object.keys(districts) as Area[])
        if (hash === undergroundHash(id)) {
          setArea(id);
          setInitialInterior("underground");
        }
      if (hash === "#plan") {
        setView("2d");
        setActiveLevel("B2");
      }
      if (hash === "#diagram") {
        setView("3d");
        setContextMode("buildings");
      }
    }
    openHash();
    window.addEventListener("hashchange", openHash);
    return () => window.removeEventListener("hashchange", openHash);
  }, []);
  const selection = getSelection(data, selectedId);
  const level = data.levels.find((item) => item.id === activeLevel);
  const search = query.trim().toLowerCase();
  const buildings = data.buildings.filter((item) =>
    `${item.name} ${data.exits
      .filter((exit) =>
        exit.destinations.some(
          (destination) => destination.buildingId === item.id,
        ),
      )
      .map((exit) => exit.code)
      .join(" ")}`
      .toLowerCase()
      .includes(search),
  );
  const exits = data.exits.filter((item) =>
    `${item.code} ${item.name}`.toLowerCase().includes(search),
  );

  function select(id: string | null) {
    setSelectedId(id);
    if (id) setPanelOpen(false);
    if (!id) return;
    const next = getSelection(data, id);
    if (next.building) {
      setContextMode((mode) => (mode === "station" ? "both" : mode));
      if (view === "2d") setActiveLevel(next.exits[0]?.levelId ?? "B1");
      else setActiveLevel("all");
    } else if (next.exit) {
      if (next.exit.destinations.length)
        setContextMode((mode) => (mode === "station" ? "both" : mode));
      if (activeLevel !== "all" || view === "2d")
        setActiveLevel(next.exit.levelId);
    } else if ((next.space || next.connector) && contextMode === "buildings")
      setContextMode("both");
  }
  function switchContext(mode: ContextMode) {
    setContextMode(mode);
    setPanelOpen(false);
    if (view === "3d" && !origin && !arrival)
      window.history.replaceState(
        null,
        "",
        mode === "buildings" ? "#diagram" : "#station",
      );
    if (mode === "buildings") {
      if (view === "3d") setActiveLevel("all");
      if (selection.space || selection.connector) setSelectedId(null);
    } else if (mode === "station" && selection.building) setSelectedId(null);
  }
  function navigate(next: View) {
    const target =
      next === "city" ? "#" + area : next === "2d" ? "#plan" : "#station";
    if (!arrival && !origin) window.history.replaceState(null, "", target);
    setPanelOpen(false);
    setView(next);
  }
  function openCity(place: Landmark | null = null) {
    setCityPlace(place);
    navigate("city");
  }
  function openStation(exit?: ExplorerExit) {
    setSelectedId(exit?.id ?? null);
    setActiveLevel(exit?.levelId ?? "all");
    setContextMode("station");
    setShowLabels(true);
    navigate("3d");
  }
  function switchView(next: "3d" | "2d") {
    navigate(next);
    if (view === "city") {
      setSelectedId(null);
      setContextMode("station");
      setActiveLevel(next === "3d" ? "all" : "B2");
      return;
    }
    if (
      next === "3d" &&
      contextMode === "buildings" &&
      !data.exits.some((exit) => exit.levelId === activeLevel)
    )
      setActiveLevel("all");
    if (next === "2d" && activeLevel === "all")
      setActiveLevel(
        selection.exit?.levelId ??
          selection.space?.levelId ??
          selection.connector?.from.levelId ??
          selection.exits[0]?.levelId ??
          "B2",
      );
  }
  const viewProps = {
    data,
    contextMode,
    activeLevel,
    selectedId,
    onSelect: select,
    separation,
    showLabels,
    resetKey,
  };

  return (
    <main className="explorer-shell">
      <header className="explorer-header">
        <a
          className="explorer-brand"
          href="#"
          onClick={(event) => {
            event.preventDefault();
            setSelectedId(null);
            setActiveLevel("all");
            setOrigin(null);
            setArrival(null);
            setInitialHash("");
            setInitialInterior(null);
            setCityKey((v) => v + 1);
            openCity();
            setContextMode("station");
            setSeparation(22);
            setResetKey((value) => value + 1);
          }}
          aria-label={districts[area].name + " explorer home"}
        >
          <span className="brand-symbol">
            <span />
            <span />
            <span />
          </span>
          <div>
            <strong>
              {districts[area].name.toUpperCase()}
              <span className="brand-japanese"> {districts[area].ja}</span>
            </strong>
            <small>STATION & NEIGHBORHOOD</small>
          </div>
        </a>
        <div className="view-switch" aria-label="Station reference">
          {area === "shibuya" ? (
            <button
              aria-pressed={view !== "city"}
              onClick={() => (view === "city" ? switchView("3d") : openCity())}
            >
              <CubeIcon />
              {view === "city" ? "Floor guide" : "Close guide"}
            </button>
          ) : (
            <a
              className="jr-plan"
              key={area}
              target="_blank"
              rel="noopener noreferrer"
              href={
                "https://www.jreast.co.jp/estation/stations/" +
                (area === "tokyo" ? "1039" : "866") +
                ".html"
              }
            >
              JR plan ↗
            </a>
          )}
        </div>
        <select
          className="area-switch"
          aria-label="Choose station"
          value={area}
          onChange={(e) => {
            const id = e.target.value as Area;
            setInitialHash("");
            setInitialInterior(null);
            setArrival(null);
            setCityPlace(null);
            setPanelOpen(false);
            setView("city");
            setArea(id);
            window.history.replaceState(null, "", "#" + id);
          }}
        >
          {(Object.keys(districts) as Area[]).map((id) => (
            <option key={id} value={id}>
              {districts[id].name}
            </option>
          ))}
        </select>
        <button
          className="mobile-explore"
          aria-expanded={panelOpen}
          onClick={() => setPanelOpen(!panelOpen)}
        >
          {panelOpen ? "Close" : "Explore"}
        </button>
      </header>
      <ShibuyaCity
        initialInterior={initialInterior}
        key={area + cityKey}
        area={area}
        initialHash={initialHash}
        origin={origin}
        arrival={arrival}
        setOrigin={setOrigin}
        setArrival={setArrival}
        reverse={() => {
          if (!origin || !arrival) return;
          setInitialHash("");
          setOrigin(arrival);
          setArrival(origin);
          setArea(origin.area);
          window.history.replaceState(null, "", "#" + origin.area);
        }}
        openPanel={() => setPanelOpen(true)}
        initialPlace={cityPlace}
        panelOpen={view === "city" && panelOpen}
        closePanel={() => setPanelOpen(false)}
        openStation={openStation}
      />
      {view !== "city" && (
        <section
          className="floor-guide"
          aria-label="Shibuya schematic floor guide"
        >
          <header>
            <strong>
              Floor guide <small>· Schematic</small>
            </strong>
            <div className="view-switch">
              <button
                aria-pressed={view === "3d"}
                onClick={() => switchView("3d")}
              >
                3D
              </button>
              <button
                aria-pressed={view === "2d"}
                onClick={() => switchView("2d")}
              >
                2D plan
              </button>
            </div>
            <button aria-label="Dismiss floor guide" onClick={() => openCity()}>
              ×
            </button>
          </header>
          <div className="explorer-workspace">
            <aside
              className={`explorer-sidebar ${panelOpen ? "is-open" : ""}`}
              aria-label="Explore station and places"
            >
              <div className="sidebar-intro">
                <span className="eyebrow">SHIBUYA　 /　 STATION ATLAS</span>
                <h1>Station guide</h1>
                <p>
                  Select a building to find its exits, or explore the station
                  floor by floor.
                </p>
              </div>
              <div className="context-control">
                <span className="control-label">Station diagram</span>
                <div className="context-switch" aria-label="Map context">
                  {(["station", "buildings", "both"] as ContextMode[]).map(
                    (mode) => (
                      <button
                        key={mode}
                        aria-pressed={contextMode === mode}
                        onClick={() => switchContext(mode)}
                      >
                        {mode === "station"
                          ? "Station"
                          : mode === "buildings"
                            ? "Buildings"
                            : "Both"}
                      </button>
                    ),
                  )}
                </div>
              </div>
              {selectedId && (
                <section
                  className="selection-card"
                  aria-label="Selection details"
                  aria-live="polite"
                >
                  <button
                    className="selection-close"
                    onClick={() => select(null)}
                    aria-label="Clear selection"
                  >
                    ×
                  </button>
                  <span className="eyebrow">
                    {selection.exit
                      ? `EXIT ${selection.exit.code} · ${selection.exit.levelId}`
                      : selection.building
                        ? "NEIGHBORHOOD"
                        : selection.connector
                          ? "BETWEEN LEVELS"
                          : `${selection.space?.levelId ?? ""} · STATION`}
                  </span>
                  <h2>
                    {selection.exit?.name ??
                      selection.building?.name ??
                      selection.space?.name ??
                      (selection.connector &&
                        `${selection.connector.kind === "lift" ? "Lift" : selection.connector.kind === "stairs" ? "Stairs" : "Escalator"} · ${selection.connector.from.levelId} ↔ ${selection.connector.to.levelId}`)}
                  </h2>
                  {selection.connector && (
                    <p>
                      Illustrative connection between{" "}
                      {selection.connector.from.levelId} and{" "}
                      {selection.connector.to.levelId}. Its position and
                      availability have not been verified for navigation.
                    </p>
                  )}
                  {selection.building && (
                    <p>{selection.building.description}</p>
                  )}
                  {selection.space && (
                    <>
                      <p>
                        Isolate {selection.space.levelId} to explore this part
                        of the station.
                      </p>
                      <button
                        className="text-button"
                        onClick={() => setActiveLevel(selection.space!.levelId)}
                      >
                        Show {selection.space.levelId} only <span>↗</span>
                      </button>
                    </>
                  )}
                  {selection.connections.map((link) => (
                    <div
                      key={`${link.exit.id}-${link.buildingId}`}
                      className="connection-detail"
                    >
                      <button
                        className="connection-title"
                        onClick={() =>
                          select(
                            selection.building ? link.exit.id : link.buildingId,
                          )
                        }
                      >
                        <span className="exit-chip">{link.exit.code}</span>
                        <span>{link.building.shortName}</span>
                        <span>↗</span>
                      </button>
                      <span className={`connection-type ${link.relationship}`}>
                        {link.relationship === "direct"
                          ? "Direct building connection"
                          : "Exit toward destination"}
                      </span>
                      <p>{link.note}</p>
                      <a
                        href={link.exit.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View source ↗
                      </a>
                      <small>{link.exit.sourceDate}</small>
                      {districtLandmarks
                        .filter((p) => p.id === link.buildingId)
                        .map((p) => (
                          <button
                            key={p.id}
                            className="text-button"
                            onClick={() => openCity(p)}
                          >
                            Show {p.name} on city map ↗
                          </button>
                        ))}
                    </div>
                  ))}
                  {selection.exit && selection.connections.length === 0 && (
                    <>
                      <p>
                        This exit is shown in the station diagram. A building
                        connection has not been mapped here.
                      </p>
                      <a
                        href={selection.exit.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Operator diagram ↗
                      </a>
                    </>
                  )}
                  {selection.building && (
                    <a
                      className="building-source"
                      href={selection.building.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Building access source ↗
                    </a>
                  )}
                </section>
              )}
              <label className="explorer-search">
                <SearchIcon />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Find a building or exit…"
                  aria-label="Find a building or exit"
                />
                {query && (
                  <button
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
              </label>
              <div className="list-tabs" aria-label="Browse places or exits">
                <button
                  aria-pressed={listTab === "places"}
                  onClick={() => setListTab("places")}
                >
                  Places <span>{buildings.length}</span>
                </button>
                <button
                  aria-pressed={listTab === "exits"}
                  onClick={() => setListTab("exits")}
                >
                  Exits <span>{exits.length}</span>
                </button>
              </div>
              <div className="place-list">
                {listTab === "places"
                  ? buildings.map((building, index) => {
                      const links = data.exits.flatMap((exit) =>
                        exit.destinations
                          .filter((link) => link.buildingId === building.id)
                          .map((link) => ({
                            code: exit.code,
                            relationship: link.relationship,
                          })),
                      );
                      return (
                        <button
                          key={building.id}
                          className={`place-row ${selectedId === building.id ? "selected" : ""}`}
                          onClick={() => select(building.id)}
                          aria-pressed={selectedId === building.id}
                        >
                          <span className="place-number">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="place-info">
                            <strong>{building.shortName}</strong>
                            <small>
                              {links
                                .map(
                                  (link) =>
                                    `${link.code} · ${link.relationship === "direct" ? "direct connection" : "toward building"}`,
                                )
                                .join(", ")}
                            </small>
                          </span>
                          <span className="row-arrow">↗</span>
                        </button>
                      );
                    })
                  : exits.map((exit) => (
                      <button
                        key={exit.id}
                        className={`place-row ${selectedId === exit.id ? "selected" : ""}`}
                        onClick={() => select(exit.id)}
                        aria-pressed={selectedId === exit.id}
                      >
                        <span className="exit-chip">{exit.code}</span>
                        <span className="place-info">
                          <strong>{exit.name}</strong>
                          <small>
                            {exit.levelId} ·{" "}
                            {exit.destinations.length
                              ? "Destination mapped"
                              : "Exit location"}
                          </small>
                        </span>
                        <span className="row-arrow">↗</span>
                      </button>
                    ))}
                {(listTab === "places" ? buildings : exits).length === 0 && (
                  <p className="empty-results">
                    No {listTab} match “{query}”. Try the{" "}
                    {listTab === "places" ? "Exits" : "Places"} tab.
                  </p>
                )}
              </div>
              <details className="map-notes">
                <summary>
                  About this diagram <span>↗</span>
                </summary>
                <p>
                  Station shapes, stairs, building envelopes and spacing are
                  illustrative. Streets, trees, roof gardens and façades form a
                  design study. Use the linked sources to check entrances and
                  routes.
                </p>
                <p>
                  Exit destinations are linked to operator and building sources.
                  Lines show associations, not turn-by-turn paths. Building
                  interiors, accessible routes and current closures are not
                  mapped.
                </p>
                <p>
                  Visual reference: station illustration dated November 2025.
                  Source dates are shown with each connection.
                </p>
              </details>
            </aside>
            <section
              className={districtView ? "map-stage district-view" : "map-stage"}
              aria-label="Interactive Shibuya map"
            >
              <div className="map-heading">
                <span className="eyebrow">
                  {districtView
                    ? "02　 /　 EXIT DIAGRAM"
                    : view === "3d"
                      ? "01　 /　 STATION MODEL"
                      : "03　 /　 FLOOR PLAN"}
                </span>
                <h2>
                  {activeLevel === "all"
                    ? contextMode === "buildings"
                      ? "Around Shibuya Station"
                      : "Shibuya Station"
                    : `${activeLevel} · ${level?.description}`}
                </h2>
                <p>
                  {contextMode === "station"
                    ? "Platforms, passages & vertical connections"
                    : contextMode === "buildings"
                      ? districtView
                        ? "Schematic view · Zoom in for exits"
                        : "Surrounding buildings & station exits"
                      : "Station & neighborhood connections"}
                </p>
              </div>
              {selectedId && (
                <button
                  className="mobile-selection"
                  onClick={() => setPanelOpen(true)}
                >
                  {selection.exit
                    ? `${selection.exit.code} · ${selection.exit.name}`
                    : (selection.building?.shortName ??
                      selection.space?.name ??
                      selection.connector?.kind)}
                  <span>Details ↗</span>
                </button>
              )}
              {view === "3d" ? (
                <Explorer3D {...viewProps} />
              ) : (
                <Explorer2D {...viewProps} />
              )}
              <div className="map-top-actions">
                <button
                  className="reset-view"
                  onClick={() => {
                    setResetKey((value) => value + 1);
                    if (view === "3d") {
                      setActiveLevel("all");
                      setSeparation(22);
                    }
                  }}
                >
                  <span>⟲</span>
                  {view === "3d" ? "Reference view" : "Reset plan"}
                </button>
              </div>
              <div className="floor-rail" aria-label="Floor filter">
                <span>LEVEL</span>
                {view === "3d" && (
                  <button
                    aria-pressed={activeLevel === "all"}
                    onClick={() => setActiveLevel("all")}
                  >
                    All
                  </button>
                )}
                {data.levels
                  .filter(
                    (item) =>
                      !districtView ||
                      data.exits.some((exit) => exit.levelId === item.id),
                  )
                  .map((item) => (
                    <button
                      key={item.id}
                      title={item.description}
                      aria-label={`Show ${item.label}`}
                      aria-pressed={activeLevel === item.id}
                      onClick={() => setActiveLevel(item.id)}
                      className={item.id === "1F" ? "ground-floor" : ""}
                    >
                      {item.label}
                    </button>
                  ))}
              </div>
              <div className="map-bottom-controls">
                <div className="scene-options">
                  {view === "3d" && (
                    <button
                      className="district-toggle"
                      onClick={() =>
                        districtView ? switchContext("station") : openCity()
                      }
                    >
                      {districtView ? "Inside station" : "City map"}
                    </button>
                  )}
                  {view === "3d" && !districtView && (
                    <label className="separation-control">
                      <span>Level spacing</span>
                      <input
                        aria-label="Level spacing"
                        type="range"
                        min="10"
                        max="34"
                        value={separation}
                        onChange={(event) =>
                          setSeparation(Number(event.target.value))
                        }
                      />
                      <span className="spacing-symbol">↕</span>
                    </label>
                  )}
                  <label className="labels-control">
                    <input
                      type="checkbox"
                      checked={showLabels}
                      onChange={(event) => setShowLabels(event.target.checked)}
                    />
                    <span>Labels</span>
                  </label>
                </div>
                <div className="map-legend">
                  {districtView ? (
                    <>
                      <span>
                        <i className="legend-garden" />
                        Roof garden
                      </span>
                      <span>
                        <i className="legend-pv" />
                        Solar panels
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        <i className="legend-platform" />
                        Platform
                      </span>
                      <span>
                        <i className="legend-lift" />
                        Lift
                      </span>
                    </>
                  )}
                  <span>
                    <i className="legend-exit" />
                    Exit
                  </span>
                  {contextMode !== "station" && (
                    <>
                      <span>
                        <i className="legend-direct" />
                        Direct
                      </span>
                      <span>
                        <i className="legend-toward" />
                        Toward
                      </span>
                    </>
                  )}
                </div>
              </div>
              <div className="map-orientation" aria-hidden="true">
                <svg viewBox="0 0 28 36">
                  <path d="M14 12 8 28l6-4 6 4Z" fill="#263f44" />
                  <text
                    x="14"
                    y="8"
                    textAnchor="middle"
                    fontSize="8"
                    fill="#263f44"
                  >
                    {view === "2d" ? "N" : "3D"}
                  </text>
                </svg>
              </div>
              <div className="map-footer">
                <span>
                  <i />
                  {districtView
                    ? "Concept model · Schematic exit locations"
                    : "Schematic geometry · source-linked destinations"}
                </span>
                <span>
                  {view === "3d"
                    ? "Drag to orbit · scroll to zoom · right-drag to pan"
                    : "Drag to pan · scroll to zoom"}
                </span>
              </div>
            </section>
          </div>
        </section>
      )}
    </main>
  );
}
