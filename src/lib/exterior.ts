import type { ExplorerSpace, Point2 } from "../types/explorer";

/** Outline the existing schematic footprint without changing its coordinates. */
export function envelopeEdges(polygon: Point2[]): [Point2, Point2][] {
  if (polygon.length < 3) return [];
  return polygon.flatMap((point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    return point[0] === next[0] && point[1] === next[1]
      ? []
      : [[point, next] as [Point2, Point2]];
  });
}

/** Two illustrative bands, including a low podium, within the display height. */
export function exteriorGuideHeights(displayHeight: number): number[] {
  if (!Number.isFinite(displayHeight) || displayHeight <= 0) return [];
  return [displayHeight * 0.2, displayHeight * 0.55];
}

/** Pick a decorative frontage near the diagram center; this is not an entrance location. */
export function illustrativeFrontage(
  polygon: Point2[],
): [Point2, Point2] | null {
  const edges = envelopeEdges(polygon);
  if (!edges.length) return null;
  const distance = ([a, b]: [Point2, Point2]) =>
    Math.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  return edges.reduce((best, edge) =>
    distance(edge) < distance(best) ? edge : best,
  );
}

/** Reuse the schematic ground plazas as non-navigational exterior context. */
export function exteriorPlazas(spaces: ExplorerSpace[]): ExplorerSpace[] {
  return spaces.filter(
    (space) => space.levelId === "1F" && space.kind === "plaza",
  );
}

/** Prefer the sky above a roof, leaving room for an anchored leader line. */
export function roofLabelPositions(
  [x, y]: Point2,
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
  zoom: number,
): Point2[] {
  const margin = width / 2 + 4;
  if (viewportWidth < margin * 2) return [];
  const cx = Math.max(margin, Math.min(x, viewportWidth - margin));
  const rise = Math.min(
    70,
    Math.max(28, (viewportWidth < 500 ? 31 : 42) * zoom),
  );
  const topSpace = y - height / 2 - 4;
  const above = topSpace >= height ? Math.min(rise, topSpace) : rise;
  return [-above, -rise - height - 7, rise, rise + height + 7]
    .map((offset): Point2 => [cx, y + offset])
    .filter(
      ([, cy]) => cy >= height / 2 + 4 && cy <= viewportHeight - height / 2 - 4,
    );
}
