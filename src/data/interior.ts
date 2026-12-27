import type { Point2 } from "../types/explorer";

/** Illustrative fixtures, aligned with the schematic B2 concourse, not surveyed infrastructure. */
export const b2Interior: {
  spaceId: string;
  columns: Point2[];
  gates: Point2[];
  signs: Point2[];
  tactile: Point2[];
} = {
  spaceId: "b2-west-concourse",
  columns: [-75, -45, -15, 15, 45].flatMap(
    (x) =>
      [
        [x, -12],
        [x, 11],
      ] as Point2[],
  ),
  gates: [-25, -21, -17, -13, -9].map((x) => [x, -2]),
  signs: [
    [-48, -12],
    [18, -12],
    [48, -12],
  ],
  tactile: [
    -85, -77, -69, -61, -53, -45, -37, -29, -21, -13, -5, 3, 11, 19, 27, 35, 43,
    51,
  ].map((x) => [x, 13]),
};
