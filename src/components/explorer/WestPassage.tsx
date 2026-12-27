"use client";

import { useEffect, useRef, useState } from "react";
import { passageParts, westSource, type WestMode } from "@/lib/west";
import { mountWest } from "./westScene";
import type { CityStatus } from "./shibuyaScene";

export default function WestPassage({
  panelOpen,
  closePanel,
  back,
}: {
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
  const part = passageParts.find((p) => p.id === room);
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
      );
    } catch {
      setStatus("error");
    }
    return () => {
      view.current?.dispose();
      view.current = undefined;
    };
  }, [attempt]);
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
          <span className="eyebrow">SHIBUYA　 /　 西口地下歩道</span>
          <h1>West passage</h1>
          <p>
            Explore the underground walkway near the west exit. Select a
            numbered section to inspect its shape.
          </p>
        </div>
        <h2 className="city-list-title">Inside the passage</h2>
        {passageParts.map((p, i) => (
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
        <button className="diagram-link" onClick={back}>
          ← Back to Shibuya
        </button>
        <p className="data-note">
          Adapted from the MLIT PLATEAU LoD4 model by JR East Consultants.
          Geometry reflects December 2024. Section names describe the model.
          Check current access on site.
        </p>
        <a
          className="diagram-link"
          href={westSource}
          target="_blank"
          rel="noopener noreferrer"
        >
          View the source model ↗
        </a>
      </aside>
      <section className="city-stage" aria-label="West underground passage">
        <div className="city-toolbar">
          <div role="group" aria-label="Passage view">
            {(["inside", "outside", "locate"] as const).map((m, i) => (
              <button
                key={m}
                aria-pressed={m === mode}
                onClick={() => switchMode(m)}
              >
                {["Cutaway", "Shell", "Locate"][i]}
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
            aria-label="Shibuya west underground passage. Drag to orbit or pan, pinch to zoom."
          />
          <div hidden={status !== "ready"}>
            {passageParts.map((p, i) => (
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
              "Loading west passage…"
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
              <strong>{part?.name ?? "West passage"}</strong>
              <small>
                {part?.detail ??
                  (mode === "locate"
                    ? mapFailed
                      ? "GSI tiles unavailable"
                      : "Surface projection · north up"
                    : mode === "outside"
                      ? "Exterior shell · drag to orbit"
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
          <span>Dec 2024 · Access unverified</span>
          <span>
            Adapted from{" "}
            <a href={westSource} target="_blank" rel="noopener noreferrer">
              MLIT / PLATEAU UC24-13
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
