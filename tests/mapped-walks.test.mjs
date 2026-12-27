// Run after prebuild. Check generated districts without freezing a live OSM snapshot.
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";
import { formatVersion } from "../scripts/mobility.mjs";
import mobility from "../.test-dist/src/lib/mobility.js";
import boarding from "../.test-dist/src/lib/boarding.js";
import streets from "../.test-dist/src/lib/streets.js";

const districts = JSON.parse(await readFile("src/data/districts.json", "utf8"));
for (const area of Object.keys(districts)) {
  test(
    area + " platform suggestions preserve both sides of the same fare gate",
    async (t) => {
      const net = JSON.parse(
        await readFile("public/" + area + "-mobility.json", "utf8"),
      );
      let count = 0;
      for (const platform of net.stops.filter((s) => s.kind === "platform")) {
        for (const avoid of [false, true]) {
          for (const option of mobility.exitOptions(
            net,
            net.stops,
            platform,
            avoid,
          )) {
            if (!option.viaGate) continue;
            const split = mobility.gatePreview(
              net,
              option.exit,
              platform,
              avoid,
            );
            assert.ok(split);
            const { gate, before, after } = split;
            assert.equal(gate.access.length, 2);
            assert.ok(gate.access.includes(before.path.at(-1)));
            assert.ok(gate.access.includes(after.path[0]));
            assert.notEqual(before.path.at(-1), after.path[0]);
            assert.equal(before.metres + after.metres, option.metres);
            assert.equal(before.gaps[0] + after.gaps[1], option.gap);
            if (avoid) assert.ok(!option.stairs);
            count++;
          }
        }
      }
      t.diagnostic(count + " two-part approaches across both stair settings");
    },
  );
  if (area !== "shibuya")
    test(
      area + " departure pins fit the terminal in both plan and 3D",
      async () => {
        const net = JSON.parse(
          await readFile("public/" + area + "-mobility.json", "utf8"),
        );
        const stops = net.stops.map(boarding.boardingGuide);
        const departures = stops.filter((s) => s.terminal);
        assert.ok(departures.length > 0);
        for (const first of departures) {
          const bays = boarding.terminalGroup(stops, first);
          const points = bays.map((s) => [s.x, s.z, s.levels[0]]);
          for (const [width, height] of [
            [320, 470],
            [360, 676],
            [830, 690],
          ]) {
            for (const plan of [false, true]) {
              const { scale, tilt, z, x } = boarding.bayCamera(
                points,
                width,
                height,
                plan,
              );
              const placed = [];
              for (const bay of bays) {
                const slot = streets.streetLabel(
                  width / 2 + (bay.x - x) * scale,
                  height / 2 + (bay.z - z) * scale * tilt,
                  18 + bay.ref.length * 7,
                  width,
                  height,
                  placed,
                );
                assert.ok(
                  slot,
                  first.ref + " hides " + bay.ref + " at " + width,
                );
                placed.push(slot);
              }
            }
          }
        }
      },
    );
  test(
    area +
      " exit walks remain contiguous and stair exclusions never add a path",
    async (t) => {
      const net = JSON.parse(
        await readFile("public/" + area + "-mobility.json", "utf8"),
      );
      assert.equal(net.formatVersion, formatVersion);
      const exits = net.stops.filter((s) => s.kind === "exit");
      const stops = net.stops.filter((s) => s.kind !== "exit");
      const missing = new Set(
        stops.filter((s) => s.kind === "bus" || s.kind === "coach"),
      );
      let connected = 0,
        noStairs = 0;
      for (const start of exits) {
        const all = mobility.walkFrom(net, start);
        const limited = mobility.walkFrom(net, start, true);
        for (const end of stops) {
          const route = all.route(end);
          const restricted = limited.route(end);
          assert.equal(route?.metres ?? null, all.distance(end));
          assert.equal(restricted?.metres ?? null, limited.distance(end));
          if (restricted) {
            assert.ok(route);
            assert.ok(
              !restricted.sections.some(
                (section) =>
                  section.kind === "steps" || section.kind === "escalator",
              ),
            );
            noStairs++;
          }
          if (!route) continue;
          connected++;
          missing.delete(end);
          assert.ok(start.access.includes(route.path[0]));
          assert.ok(end.access.includes(route.path.at(-1)));
          let at = 0,
            metres = 0;
          for (const section of route.sections) {
            assert.ok(section.path.length >= 2);
            for (const [i, id] of section.path.entries()) {
              if (i > 0) at++;
              assert.equal(route.path[at], id);
            }
            assert.equal(section.fromLevel, net.nodes[section.path[0]][2]);
            assert.equal(section.toLevel, net.nodes[section.path.at(-1)][2]);
            metres += section.metres;
          }
          assert.equal(at, route.path.length - 1);
          assert.equal(metres, route.metres);
        }
      }
      assert.ok(connected > 0);
      for (const stop of stops.filter((s) =>
        ["bus", "coach", "taxi"].includes(s.kind),
      )) {
        const suggestions = mobility.exitOptions(net, exits, stop, false);
        for (const option of suggestions.slice(0, 3)) {
          const forward = mobility.findWalk(net, option.exit, stop);
          assert.ok(
            forward,
            "Exit suggestion must work in the forward direction",
          );
        }
      }
      t.diagnostic(
        `${net.date} · ${connected}/${exits.length * stops.length} pairs with paths · ${noStairs} without mapped stairs or escalators · ${missing.size} bus/coach records without a walk from any exit`,
      );
    },
  );
}
