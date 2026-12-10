// Geometry for the fictional wildfire map (600 x 600 map units).
// The zone shapes, on-map labels, and legend all read from this one list so
// the colors and names can never drift apart.

export type Point = { x: number; y: number };

/** Map markers are drawn as 44-unit circles centered on their point. */
export const MARKER_RADIUS = 22;

export const homePoint: Point = { x: 270, y: 315 };
export const firePoint: Point = { x: 430, y: 210 };
export const roadClosurePoint: Point = { x: 388, y: 315 };

export type ZoneId = "A" | "B" | "C";

export interface EvacuationZone {
  id: ZoneId;
  /** Full name used in the legend, e.g. "Evacuation Order". */
  name: string;
  /** Short word shown on the map label. */
  shortName: string;
  fill: string;
  fillOpacity: number;
  stroke: string;
  strokeDasharray?: string;
  /** Dark shade of the zone color, readable on the light label background. */
  textColor: string;
  points: Point[];
  /** Center of the on-map label. */
  label: Point;
}

// Drawn largest first so Zone A sits on top of B, and B on top of C.
export const evacuationZones: EvacuationZone[] = [
  {
    id: "C",
    name: "Advisory",
    shortName: "Advisory",
    fill: "#F4C95D",
    fillOpacity: 0.22,
    stroke: "#CAB04B",
    strokeDasharray: "5 5",
    textColor: "#7C6512",
    points: [
      { x: 285, y: 35 },
      { x: 575, y: 55 },
      { x: 595, y: 360 },
      { x: 445, y: 395 },
      { x: 300, y: 393 },
      { x: 168, y: 355 },
      { x: 150, y: 250 },
      { x: 240, y: 160 },
    ],
    label: { x: 214, y: 236 },
  },
  {
    id: "B",
    name: "Prepare",
    shortName: "Prepare",
    fill: "#F29F38",
    fillOpacity: 0.26,
    stroke: "#D99139",
    strokeDasharray: "6 4",
    textColor: "#9A5A0E",
    points: [
      { x: 330, y: 92 },
      { x: 545, y: 102 },
      { x: 562, y: 300 },
      { x: 425, y: 362 },
      { x: 300, y: 372 },
      { x: 208, y: 342 },
      { x: 218, y: 282 },
      { x: 300, y: 222 },
    ],
    label: { x: 330, y: 266 },
  },
  {
    id: "A",
    name: "Evacuation Order",
    shortName: "Order",
    fill: "#D64545",
    fillOpacity: 0.28,
    stroke: "#D64545",
    textColor: "#A32B2B",
    points: [
      { x: 398, y: 118 },
      { x: 505, y: 128 },
      { x: 530, y: 255 },
      { x: 455, y: 305 },
      { x: 368, y: 250 },
    ],
    label: { x: 422, y: 163 },
  },
];

export function zonePath(points: Point[]): string {
  return (
    points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join("") + "Z"
  );
}

/** Ray-casting point-in-polygon test. */
export function pointInPolygon(point: Point, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** The most urgent zone containing the point (A beats B beats C). */
export function zoneAt(point: Point): EvacuationZone | undefined {
  return [...evacuationZones]
    .reverse()
    .find((zone) => pointInPolygon(point, zone.points));
}
