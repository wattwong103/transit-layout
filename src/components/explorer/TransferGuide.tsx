import type { Area } from "@/lib/shibuya";
import { platformGuide } from "@/lib/platforms";
import { canDrive, parkingGuides, roadGuide } from "@/lib/road";
import {
  boardingGuide,
  tokyu as bays,
  keio,
  markTerminal,
} from "@/lib/boarding";
import {
  kinds,
  departureTitle,
  title,
  type Stop,
  type Walk,
  type WalkSection,
  type ExitOption,
  type GatePreview,
} from "@/lib/mobility";
import { useState, type ReactNode } from "react";

const airport = "https://www.tokyubus.co.jp/airport/de-shibuyamark.html";
const basta = "https://www.jrbuskanto.co.jp/jwp/bus_stop/shinjuku_basta";
const mark = "https://www.tokyubus.co.jp/airport/terminal/pdf/smc_guide_jp.pdf";
const kusatsu =
  "https://www.tokyubus.co.jp/highway/omnibus/high-shibuyakusatsu.html";
const guides: Record<Area, string[][]> = {
  shibuya: [
    ["Tokyu bays", bays],
    ["Keio bays", keio],
    ["JR East", "https://www.jreast.co.jp/estation/stations/808.html"],
    ["Metro", "https://www.tokyometro.jp/station/shibuya/index.html"],
    [
      "Tokyu rail",
      "https://www.tokyu.co.jp/railway/station_map/pdf/ty01-shibuya_2.pdf",
    ],
    [
      "Keio",
      "https://www.keio.co.jp/assets/pdf/global/routes/stations/shibuya/k55_shibuya.pdf",
    ],
    [
      "Tokyu buses",
      "https://www.tokyubus.co.jp/route/routemap/digital/pdf/jp_01_shibuya.pdf",
    ],
    ["Haneda", airport],
    ["Narita", "https://www.tokyubus.co.jp/airport/easylim-shibuya.html"],
    ["Mark City", mark],
    ["Kusatsu", kusatsu],
  ],
  tokyo: [
    ["JR East", "https://www.jreast.co.jp/estation/stations/1039.html"],
    ["JR coaches", "https://www.jrbuskanto.co.jp/jwp/bus_stop/tokyo"],
    ["Yaesu", "https://bt-tokyoyaesu.com/howtoride/"],
  ],
  shinjuku: [
    ["JR East", "https://www.jreast.co.jp/estation/stations/866.html"],
    ["Busta", basta],
  ],
};
function Link({ url, children }: { url: string; children: ReactNode }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {children} ↗
    </a>
  );
}
export function Guides({ area }: { area: Area }) {
  return (
    <div className="guides">
      <strong>Operator maps</strong>
      <Link url={parkingGuides[area][1]}>{parkingGuides[area][0]}</Link>
      <Link
        url={"https://www.kotsu.metro.tokyo.jp/bus/noriba/" + area + ".html"}
      >
        Toei buses
      </Link>
      {guides[area].map(([label, url]) => (
        <Link key={label} url={url}>
          {label}
        </Link>
      ))}
    </div>
  );
}
export function withGuide(s: Stop): Stop {
  if (s.kind === "car" || s.kind === "taxi") return roadGuide(s);
  if (s.dropOff) return boardingGuide(s);
  if (s.kind === "platform") return platformGuide(s);
  if (s.id === "node/1681588685" || s.id === "node/12336491231")
    return {
      ...s,
      note: "Legacy exit number · Check current signs",
      guide: "https://www.tokyometro.jp/station/shibuya/index.html",
    };
  if (s.id === "node/8007279055" && s.ref === "9")
    return {
      ...s,
      name: "Shibuya Fukuras · Haneda / Narita",
      keywords: "羽田空港 成田空港",
      note: "Fukuras · 1F · Check airport and ticket",
      guide: airport,
      signed: "1F",
      kind: "coach",
    };
  if (s.id === "node/2272400798")
    return {
      ...s,
      name: "Hachiko Bus · East Exit",
      ref: "60",
      keywords: "恵比寿 代官山",
      routes: "Bay 60 · Ebisu / Daikanyama",
      note: "Approximate stop. Verify bay 60 on the Tokyu map",
      guide: bays,
    };
  return boardingGuide(s);
}
export function secondary(s: Stop) {
  if (s.dropOff) return "Alighting · 降車専用 · " + s.name;
  if (s.destination)
    return [s.destination, s.routes?.replaceAll(";", " / ")]
      .filter(Boolean)
      .join(" · ");
  return (
    [
      title(s) !== s.name ? s.name : null,
      s.name !== s.ja ? s.ja : null,
      s.signed,
      s.routes,
      s.kind === "station" ? s.operator : null,
      s.kind === "station" ? s.ref : null,
    ]
      .filter(Boolean)
      .join(" · ") || kinds[s.kind]
  );
}
function directions(to: Stop, from: Stop | null, mode: string) {
  const params = new URLSearchParams({
    api: "1",
    destination: [to.lat, to.lon].join(","),
    travelmode: mode,
  });
  if (from) params.set("origin", [from.lat, from.lon].join(","));
  return "https://www.google.com/maps/dir/?" + params.toString();
}
function TerminalAccess({
  terminal,
}: {
  terminal: NonNullable<Stop["terminal"]>;
}) {
  const shinjuku = terminal === "busta";
  const a = terminal === "yaesuA";
  return (
    <details className="trip-options">
      <summary>
        From JR to{" "}
        {shinjuku ? "Busta 4F" : a ? "Yaesu A · B1F" : "Yaesu B · B2F"}
      </summary>
      {shinjuku ? (
        <p>
          Use JR New South Gate (新南改札) for the direct connection. When it’s
          closed, use South Gate. Follow signs for departures on 4F. Arrivals
          are on 3F.
        </p>
      ) : (
        <>
          <p>
            From the JR Yaesu gates, follow signs for Yaechika (八重洲地下街) on
            B1F.{" "}
            {a
              ? "Continue to Tofrom Yaesu (トフロムヤエス). The A bays are on B1F."
              : "Continue to Tokyo Midtown Yaesu (東京ミッドタウン八重洲). The ticket counter is on B1F. Go down to B2F for the B bays."}
          </p>
          <p>
            Early and late access through the mall is limited. Check the street
            route on the access map.
          </p>
        </>
      )}
      <p>
        <Link
          url={
            shinjuku
              ? "https://shinjuku-busterminal.co.jp/en/access/"
              : "https://bt-tokyoyaesu.com/en/accessmap-a-en/"
          }
        >
          Access map
        </Link>
        {" · "}
        <Link
          url={
            shinjuku
              ? "https://shinjuku-busterminal.co.jp/en/operation_busservice/"
              : "https://bt-tokyoyaesu.com/en/gate-en/"
          }
        >
          Today’s departures
        </Link>
      </p>
    </details>
  );
}
function CopyLink({ hash }: { hash: string }) {
  const [feedback, setFeedback] = useState("");
  async function copy() {
    const url = new URL(hash, window.location.href);
    url.search = "";
    try {
      await navigator.clipboard.writeText(url.href);
      setFeedback("Copied");
    } catch {
      setFeedback("Copy the address bar");
    }
  }
  return (
    <button onClick={copy} aria-live="polite">
      {feedback || "Copy link"}
    </button>
  );
}
export function Trip({
  parking,
  showParking,
  split,
  showAfterGate,
  permalink,
  suggestions,
  startAt,
  streetDetail,
  avoidStairs,
  toggleStairs,
  section,
  inspect,
  remote,
  from,
  to,
  walk,
  begin,
  clear,
  swap,
  choose,
  diagram,
}: {
  permalink: string | null;
  parking: Stop[];
  showParking: (s: Stop) => void;
  split: GatePreview | null;
  showAfterGate: (after: boolean) => void;
  suggestions?: ExitOption[];
  startAt: (exit: Stop) => void;
  remote?: string;
  from: Stop | null;
  to: Stop | null;
  walk: Walk | null;
  section: WalkSection | null;
  inspect: (s: WalkSection | null) => void;
  avoidStairs: boolean;
  streetDetail?: () => void;
  toggleStairs: () => void;
  begin: () => void;
  clear: () => void;
  swap: () => void;
  choose: () => void;
  diagram?: () => void;
}) {
  const s = to || from;
  if (!s) return null;
  const pair = from && to;
  const second = split && walk === split.after;
  if (walk && section) {
    const index = walk.sections.indexOf(section);
    const name = {
      walk: "Path",
      crossing: "Crossing",
      lift: "Lift",
      steps: "Stairs",
      escalator: "Escalator",
    }[section.kind];
    const last = index === walk.sections.length - 1;
    return (
      <section className="trip" aria-label="Walk sections">
        <button
          className="city-clear"
          aria-label="Show entire walk"
          onClick={() => inspect(null)}
        >
          ×
        </button>
        <div aria-live="polite" aria-atomic="true">
          <small className="eyebrow">
            {split ? (second ? "FROM GATE" : "TO GATE") : "MAPPED PATH"}　
            {index + 1} / {walk.sections.length}
          </small>
          <strong>
            {name} {section.heading}
            {section.metres > 0 && ` · ~${section.metres} m`}
          </strong>
          <p>
            Mapped level {section.fromLevel}
            {section.fromLevel !== section.toLevel && " → " + section.toLevel} ·
            Dark line ends at the dot
          </p>
          {index === 0 && walk.gaps[0] > 0 && (
            <p>First {walk.gaps[0]} m from A unmapped.</p>
          )}
          {last && walk.gaps[1] > 0 && (
            <p>Last {walk.gaps[1]} m to B unmapped.</p>
          )}
        </div>
        <div className="trip-actions">
          <button onClick={() => inspect(null)}>
            {split ? "Both walks" : "Full route"}
          </button>
          {index > 0 && (
            <button onClick={() => inspect(walk.sections[index - 1])}>
              ← Previous
            </button>
          )}
          {!last && (
            <button onClick={() => inspect(walk.sections[index + 1])}>
              Next →
            </button>
          )}
        </div>
      </section>
    );
  }
  return (
    <section className="trip" aria-label="Transfer details">
      <button className="city-clear" onClick={clear} aria-label="Clear trip">
        ×
      </button>
      <div aria-live="polite">
        <strong>
          {remote && remote + " · "}
          {from && departureTitle(from)}
          {from && " → "}
          {to ? title(to) : "Choose a destination"}
        </strong>
        <p>
          {kinds[s.kind]} · {secondary(s)}{" "}
          {s.operator &&
            s.kind !== "station" &&
            " · " + s.operator.split(";")[0]}
        </p>
        {s.note && (
          <p>
            {s.note} {s.guide && <Link url={s.guide}>Guide</Link>}
          </p>
        )}
        {!remote &&
          walk &&
          ((to?.plaza && (!split || second)) || (from?.plaza && !second)) && (
            <p>
              Walk preview {to?.plaza ? "ends" : "starts"} at the plaza edge.
              Follow local signs between the sidewalk and the bay.
            </p>
          )}
        {to?.terminal && <TerminalAccess terminal={to.terminal} />}
        {to?.id === markTerminal && to.ref === "91;92" ? (
          <details className="trip-options">
            <summary>Getting to Mark City 5F</summary>
            <p>
              From underground, take A5b to East Mall 1F. From JR Central or the
              Ginza Line, follow signs for the Inokashira Line to the 2F link.
            </p>
            <p>
              East lift 5 stops at 4F. Change to the escalator for 5F. West lift
              6 reaches 5F directly, with steps on the 1F approach.
            </p>
            <p>
              Outside mall hours, follow the exterior signs for west lift 6.
              Confirm access on site. <Link url={mark}>Tokyu access map</Link>
            </p>
          </details>
        ) : (
          suggestions &&
          (!to?.terminal || suggestions.length > 0) && (
            <details className="trip-options">
              <summary>Walk from an exit</summary>
              <label>
                <input
                  type="checkbox"
                  checked={avoidStairs}
                  onChange={toggleStairs}
                />
                Skip mapped stairs and escalators
              </label>
              {suggestions.length ? (
                <p>
                  Nearby mapped walks. Check which exit you can reach. Gaps can
                  contain barriers.
                </p>
              ) : (
                <p>
                  No matching walk from a mapped exit. Check signs and operator
                  maps.
                </p>
              )}
              {suggestions.some((option) => option.viaGate) && (
                <p>
                  Two walks separated by a ticket gate. Confirm fare and
                  direction.
                </p>
              )}
              {suggestions.map(({ exit, metres, gap, stairs }) => (
                <button key={exit.id} onClick={() => startAt(exit)}>
                  <b>{departureTitle(exit)}</b>
                  <span>
                    ~{metres} m{gap > 0 && " + " + gap + " m gap"}
                    {stairs && " · stairs/escalator"} →
                  </span>
                </button>
              ))}
            </details>
          )
        )}
        {to && parking.length > 0 && (
          <details className="trip-options">
            <summary>Nearby parking</summary>
            <p>
              Straight-line distance to {title(to)}. Select a car park to change
              the destination. Check entrance signs, fees and availability.
            </p>
            {parking.map((p) => (
              <button
                key={p.id}
                onClick={() => showParking(p)}
                disabled={p.id === from?.id}
              >
                <b>{p.name}</b>
                <span>
                  ~{Math.round(Math.hypot(p.x - to.x, p.z - to.z))} m →
                </span>
              </button>
            ))}
          </details>
        )}
        {from && !to && (
          <p>Pick another place here or switch stations above.</p>
        )}
        {pair && remote && (
          <p>Open Transit for connections between stations.</p>
        )}
        {pair && !remote && avoidStairs && (
          <p>
            Mapped stairs and escalators excluded. Accessibility unverified.
          </p>
        )}
        {split && (
          <>
            <p>
              Two separate walks at {split.gate.name} · level{" "}
              {split.before.sections.at(-1)?.toLevel}. Check fare and gate
              direction before crossing.
            </p>
            <div className="trip-actions">
              <button
                aria-pressed={!second}
                onClick={() => showAfterGate(false)}
              >
                A → Gate · {split.before.metres} m
              </button>
              <button
                aria-pressed={!!second}
                onClick={() => showAfterGate(true)}
              >
                Gate → B · {split.after.metres} m
              </button>
            </div>
          </>
        )}
        {pair &&
          !remote &&
          (walk ? (
            <p>
              <b>~{walk.metres} m</b>{" "}
              {split ? (second ? "from gate" : "to gate") : "on mapped paths"}
              {walk.steps ? " · stairs" : ""}
              {walk.lift ? " · lift" : ""}.{" "}
              {walk.sections.some((part) => part.kind === "escalator") &&
                "Includes escalator. "}
              {(split
                ? [split.before.gaps[0], split.after.gaps[1]]
                : walk.gaps
              ).map(
                (d, i) =>
                  d > 0 && (
                    <span key={i}>
                      {i === 0 ? "Start" : "End"} gap {d} m.{" "}
                    </span>
                  ),
              )}
              Check gates and signs.
            </p>
          ) : (
            <p>
              No connected walk found. Check external directions and station
              signs.
            </p>
          ))}
      </div>
      <div className="trip-actions">
        {!from ? (
          <button onClick={begin}>Start here</button>
        ) : pair ? (
          <button onClick={swap}>⇄ Reverse</button>
        ) : (
          <button onClick={choose}>Find end</button>
        )}
        {diagram && <button onClick={diagram}>Diagram</button>}
        {streetDetail && <button onClick={streetDetail}>Street detail</button>}
        {pair && !remote && (
          <button aria-pressed={avoidStairs} onClick={toggleStairs}>
            {avoidStairs ? "✓ " : ""}Skip stairs
          </button>
        )}
        {walk && (
          <button onClick={() => inspect(walk.sections[0])}>Trace walk</button>
        )}
        {permalink && <CopyLink key={permalink} hash={permalink} />}
        {(!from || pair) && (
          <>
            <Link url={directions(s, from, "walking")}>Walk</Link>
            <Link url={directions(s, from, "transit")}>Transit</Link>
            {canDrive(s) && (
              <Link
                url={directions(
                  s,
                  from && canDrive(from) ? from : null,
                  "driving",
                )}
              >
                {from && !canDrive(from) ? "Drive from your location" : "Drive"}
              </Link>
            )}
          </>
        )}
        <Link url={"https://www.openstreetmap.org/" + s.id}>OSM</Link>
      </div>
    </section>
  );
}
