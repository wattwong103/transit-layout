"use client";

import { useEffect, useRef, useState } from "react";
import {
  passageParts,
  westSource,
  undergroundViews,
  type WestMode,
} from "@/lib/west";
import { mountWest } from "./westScene";
import type { Area } from "@/lib/shibuya";
import districts from "@/data/districts.json";
import type { CityStatus } from "./shibuyaScene";

export default function WestPassage({
  area,
  underground,
  other,
  panelOpen,
  closePanel,
  back,
}: {
  area: Area;
  underground: boolean;
  other: () => void;
  panelOpen: boolean;
  closePanel: () => void;
  back: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<ReturnType<typeof mountWest>>();
  const [mode, setMode] = useState<WestMode>("inside");
  const [room, setRoom] = useState<string | null>(null);
  const [status, setStatus] = useState<CityStatus>("loading");
  const [mapFailed, setMapFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const parts = underground ? undergroundViews[area] : passageParts;
  const district = districts[area];
  const title = underground ? "Underground" : "West passage";
  const source = underground
    ? "https://www.geospatial.jp/ckan/dataset/plateau-" +
      district.source +
      "-2023"
    : westSource;
  const part = parts.find((p) => p.id === room);
  function focus(id: string | null) {
    setMode("inside");
    setRoom(id);
    view.current?.show("inside", id);
  }
  useEffect(() => {
    setStatus("loading");
    setMapFailed(false);
    try {
      view.current = mountWest(
        canvas.current!,
        setStatus,
        () => setMapFailed(true),
        focus,
        underground,
        area,
      );
    } catch {
      setStatus("error");
    }
    return () => {
      view.current?.dispose();
      view.current = undefined;
    };
  }, [attempt, underground, area]);
  useEffect(() => {
    view.current?.show(mode, room);
  }, [mode, room, attempt]);
  function choose(id: string | null) {
    closePanel();
    focus(id);
  }
  function switchMode(next: WestMode) {
    closePanel();
    setRoom(null);
    setMode(next);
    view.current?.show(next, null);
  }
  return (
    <div className="explorer-workspace city-workspace passage">
      <aside
        className={"explorer-sidebar " + (panelOpen ? "is-open" : "")}
        aria-label="Passage sections"
      >
        <div className="sidebar-intro">
          <span className="eyebrow">
            {district.name.toUpperCase()}　 /　{" "}
            {underground ? "地下街" : "西口地下歩道"}
          </span>
          <h1>{title}</h1>
          <p>
            {underground
              ? {
                  shibuya:
                    "Explore the B1–B3 model. Select a view to inspect the halls, openings and stairs.",
                  tokyo:
                    "Explore the Yaesu-side B1 passages east of Tokyo Station. Coverage is limited to the modeled halls and branches.",
                  shinjuku:
                    "Explore the underground passages north of Shinjuku Station. The model covers part of the surrounding district.",
                }[area]
              : "Explore the underground walkway near the west exit. Select a numbered section to inspect its shape."}
          </p>
        </div>
        <h2 className="city-list-title">
          {underground ? "Concourse views" : "Inside the passage"}
        </h2>
        {parts.map((p, i) => (
          <button
            key={p.id}
            className="place-row"
            aria-pressed={p === part}
            onClick={() => choose(p.id)}
          >
            <span className="passage-number" style={{ background: p.color }}>
              {i + 1}
            </span>
            <span className="place-info">
              <strong>{p.name}</strong>
              <small>{p.detail}</small>
            </span>
            <span className="row-arrow">↗</span>
          </button>
        ))}
        {area === "shibuya" && (
          <button className="west-link" onClick={other}>
            {underground ? "West passage" : "Underground"}{" "}
            <span>3D cutaway →</span>
          </button>
        )}
        <button className="diagram-link" onClick={back}>
          ← Back to {district.name}
        </button>
        <p className="data-note">
          {underground
            ? "Adapted from Tokyo Metropolitan Government / PLATEAU 2023. Rust marks modeled doors. Teal marks fixtures. Numbers indicate viewpoints."
            : "Adapted from the MLIT PLATEAU LoD4 model by JR East Consultants. Geometry reflects December 2024. Section names describe the model."}{" "}
          Check current access on site.
        </p>
        <a
          className="diagram-link"
          href={source}
          target="_blank"
          rel="noopener noreferrer"
        >
          View the source model ↗
        </a>
      </aside>
      <section className="city-stage" aria-label={title}>
        <div className="city-toolbar">
          <div role="group" aria-label="Passage view">
            {(["inside", "outside", "locate"] as const).map((m, i) => (
              <button
                key={m}
                aria-pressed={m === mode}
                onClick={() => switchMode(m)}
              >
                {["Cutaway", underground ? "Floors" : "Shell", "Locate"][i]}
              </button>
            ))}
          </div>
          <button
            className="city-reset"
            aria-label="Reset passage view"
            onClick={() => switchMode(mode)}
          >
            ↺ <span>Reset</span>
          </button>
        </div>
        <div className="city-viewport">
          <canvas
            key={attempt}
            ref={canvas}
            aria-label={title + ". Drag to orbit or pan, pinch to zoom."}
          />
          <div hidden={status !== "ready"}>
            {parts.map((p, i) => (
              <button
                key={p.id}
                data-room={p.id}
                className="passage-number passage-pin"
                style={{ background: p.color }}
                aria-label={"Inspect " + p.name}
                title={p.name}
                onClick={() => choose(p.id)}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
        {status !== "ready" && (
          <div className="city-message" role="status">
            {status === "loading" ? (
              "Loading " + title + "…"
            ) : (
              <>
                Passage unavailable.{" "}
                <button onClick={() => setAttempt((n) => n + 1)}>Retry</button>
                <button onClick={back}>City</button>
              </>
            )}
          </div>
        )}
        <div className="city-controls">
          <div className="city-detail">
            <div aria-live="polite">
              <strong>{part?.name ?? title}</strong>
              <small>
                {part?.detail ??
                  (mode === "locate"
                    ? mapFailed
                      ? "GSI tiles unavailable"
                      : "Surface projection · north up"
                    : mode === "outside"
                      ? underground
                        ? "Floor surfaces · north up"
                        : "Exterior shell · drag to orbit"
                      : "Choose a numbered section")}
              </small>
            </div>
            {part ? (
              <button className="city-open-exit" onClick={() => choose(null)}>
                All sections
              </button>
            ) : (
              <button className="city-open-exit" onClick={back}>
                City map
              </button>
            )}
          </div>
        </div>
        <footer className="city-footer">
          <span>{underground ? "2023" : "Dec 2024"} · Access unverified</span>
          <span>
            Adapted from{" "}
            <a href={source} target="_blank" rel="noopener noreferrer">
              {underground ? "Tokyo / PLATEAU" : "MLIT / PLATEAU UC24-13"}
            </a>
            {mode === "locate" && (
              <>
                {" "}
                ·{" "}
                <a
                  href="https://maps.gsi.go.jp/development/ichiran.html"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GSI 地理院タイル
                </a>
              </>
            )}
          </span>
        </footer>
      </section>
    </div>
  );
}
