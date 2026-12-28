import { useState } from "react";
import type { Layer, Layers } from "../../lib/layers";
import type { Area } from "../../lib/shibuya";
import { westSource } from "../../lib/west";

export default function LayerControls({
  area,
  layers,
  toggle,
  opacity,
  setOpacity,
  restore,
}: {
  area: Area;
  layers: Layers;
  toggle: (key: Layer) => void;
  opacity: number;
  setOpacity: (n: number | null) => void;
  restore: () => void;
}) {
  const [open, setOpen] = useState(false);
  function item(key: Layer, name: string, color?: string) {
    return (
      <label>
        <input
          type="checkbox"
          checked={layers[key]}
          onChange={() => toggle(key)}
        />
        {color && <i style={{ background: color }} />}
        {name}
      </label>
    );
  }
  return (
    <section
      className="layer-tools"
      aria-label="Map layers"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          e.currentTarget.querySelector("button")?.focus();
        }
      }}
    >
      <button
        className="layers-button"
        aria-expanded={open}
        aria-controls="district-layers"
        onClick={() => setOpen(!open)}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M2 6l8-4 8 4-8 4zM2 10l8 4 8-4M2 14l8 4 8-4" />
        </svg>
        Layers
      </button>
      {open && (
        <section className="layer-panel" id="district-layers">
          <header>
            <strong>Map layers</strong>
            <button onClick={restore}>Defaults</button>
            <button aria-label="Close layers" onClick={() => setOpen(false)}>
              ×
            </button>
          </header>
          <fieldset>
            <legend>Wayfinding</legend>
            {item("route", "Selected trip", "#c32056")}
            {item("pins", "Stop pins")}
            {item("results", "Search results")}
            {item("landmarks", "Landmarks")}
          </fieldset>
          <fieldset>
            <legend>Station interior</legend>
            {item("underground", "Concourse")}
            {area === "shibuya" && item("west", "West passage")}
            {item("walls", "Walls")}
            {item("fixtures", "Doors & fixtures")}
            {area === "shibuya" && item("shell", "West shell")}
          </fieldset>
          <fieldset>
            <legend>Transit network</legend>
            {item("walks", "Walkways", "#428c84")}
            {item("rail", "Rail tracks", "#687787")}
            {item("stairs", "Stairs & escalators", "#ce703d")}
            {item("facilities", "Gates & lifts")}
            {item("platforms", "Platforms", "#eab75c")}
            {item("halls", "Halls & bays")}
          </fieldset>
          <fieldset>
            <legend>Outside</legend>
            {item("buildings", "Buildings")}
            {item("facades", "Façade detail")}
            {item("streets", "Streets")}
            {item("paint", "Road markings")}
            {item("furniture", "Street fixtures")}
            {item("shadows", "Shadows")}
            {item("map", "GSI map")}
          </fieldset>
          <section className="opacity-control">
            Buildings
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              aria-label="Building opacity"
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
            />
            <button onClick={() => setOpacity(null)}>Auto</button>
          </section>
          <small>
            Levels are illustrative. Compare horizontal positions only.{" "}
            {area === "shibuya" && (
              <a href={westSource} rel="noopener noreferrer" target="_blank">
                West passage source ↗
              </a>
            )}
          </small>
        </section>
      )}
    </section>
  );
}
