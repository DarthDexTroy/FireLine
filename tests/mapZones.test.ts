import test from "node:test";
import assert from "node:assert/strict";
import {
  MARKER_RADIUS,
  evacuationZones,
  firePoint,
  homePoint,
  pointInPolygon,
  zoneAt,
  type Point,
} from "../src/data/mapZones";
import { shelters } from "../src/data/demo";

const zone = (id: "A" | "B" | "C") =>
  evacuationZones.find((z) => z.id === id)!;

function circle(center: Point, radius: number, steps = 16): Point[] {
  return Array.from({ length: steps }, (_, i) => ({
    x: center.x + radius * Math.cos((2 * Math.PI * i) / steps),
    y: center.y + radius * Math.sin((2 * Math.PI * i) / steps),
  }));
}

test("zones are labeled A Order (red), B Prepare (orange), C Advisory (yellow)", () => {
  assert.deepEqual(
    evacuationZones.map((z) => [z.id, z.name, z.fill]),
    [
      ["C", "Advisory", "#F4C95D"],
      ["B", "Prepare", "#F29F38"],
      ["A", "Evacuation Order", "#D64545"],
    ],
  );
});

test("the saved Home marker sits entirely inside Zone B, not Zone A", () => {
  assert.equal(zoneAt(homePoint)?.id, "B");
  for (const p of circle(homePoint, MARKER_RADIUS)) {
    assert.ok(pointInPolygon(p, zone("B").points), `edge ${p.x},${p.y}`);
    assert.ok(!pointInPolygon(p, zone("A").points), `edge ${p.x},${p.y}`);
  }
});

test("the wildfire marker sits inside Zone A", () => {
  assert.equal(zoneAt(firePoint)?.id, "A");
});

test("zones nest: every corner of A is in B, every corner of B is in C", () => {
  for (const p of zone("A").points)
    assert.ok(pointInPolygon(p, zone("B").points));
  for (const p of zone("B").points)
    assert.ok(pointInPolygon(p, zone("C").points));
});

test("each zone's map label sits inside its own zone", () => {
  for (const z of evacuationZones) assert.equal(zoneAt(z.label)?.id, z.id);
});

test("shelters stay outside every evacuation zone", () => {
  for (const s of shelters) assert.equal(zoneAt(s), undefined, s.name);
});
