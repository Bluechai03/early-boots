import type { Trip } from "./strapi";

/** One place on a route: across and down the map in blocks, km from the start, height in metres, minutes from the start. */
export type Step = [x: number, y: number, km: number, metres: number, minutes: number];

/** The data behind a 3D map. Heights and slopes have one character for each block, row by row from the north. */
export type Terrain = {
  columns: number;
  rows: number;
  /** How many levels the heights have, from the lowest place to the highest. */
  levels: number;
  lowest: number;
  highest: number;
  blockMetres: number;
  latitude: number;
  longitude: number;
  heights: string;
  slopes: string;
  /** The blocks with water on them. */
  water: number[];
};

/** Every route has this many steps after the start, evenly spaced. */
export const LAST_STEP = 200;
const between = (from: number, to: number, share: number) => from + (to - from) * share;
const isNumbers = (value: unknown, length?: number): value is number[] =>
  Array.isArray(value) && value.every(Number.isFinite) && (length === undefined || value.length === length);

/** The map data is typed in as JSON, so a map with a mistake is left out instead of breaking the page. */
export function readTerrain(data: unknown): { terrain: Terrain; steps: Step[] } | null {
  const { route, ...terrain } = (data ?? {}) as Terrain & { route: Step[] };
  const { columns, rows, levels, lowest, highest, blockMetres, latitude, longitude, heights, slopes, water } = terrain;
  const right =
    isNumbers([columns, rows, levels, lowest, highest, blockMetres, latitude, longitude]) &&
    // The places on the map are stored in one byte each.
    [columns, rows].every((size) => Number.isInteger(size) && size > 1 && size < 256) &&
    levels > 0 &&
    typeof heights === "string" &&
    /^[0-9A-Z]+$/.test(heights) &&
    heights.length === columns * rows &&
    typeof slopes === "string" &&
    /^[0-4]+$/.test(slopes) &&
    slopes.length === columns * rows &&
    isNumbers(water) &&
    Array.isArray(route) &&
    route.length === LAST_STEP + 1 &&
    route.every((step) => isNumbers(step, 5));
  return right ? { terrain, steps: route } : null;
}

/** A route from the heights an editor typed in, for a hike without a map. */
export function stepsFromHeights({ elevation, hours }: Pick<Trip, "elevation" | "hours">): Step[] | null {
  if (elevation.length < 2) return null;
  const points = elevation.toSorted((a, b) => a.km - b.km);
  const total = points.at(-1)!.km;
  if (total <= 0) return null;
  return Array.from({ length: LAST_STEP + 1 }, (_, step) => {
    const km = (step / LAST_STEP) * total;
    const next = Math.max(1, points.findIndex((point) => point.km >= km));
    const [a, b] = [points[next - 1], points[next]];
    const metres = between(a.metres, b.metres, (km - a.km) / (b.km - a.km || 1));
    return [0, 0, km, metres, (step / LAST_STEP) * hours * 60];
  });
}

/** A place between two steps. */
export function stepAt(steps: Step[], at: number): Step {
  const index = Math.min(steps.length - 2, Math.floor(at));
  return steps[index].map((value, part) => between(value, steps[index + 1][part], at - index)) as Step;
}

export function routeFacts(steps: Step[]) {
  const heights = steps.map(([, , , metres]) => metres);
  const highest = Math.max(...heights);
  return { km: steps.at(-1)![2], highest, lowest: Math.min(...heights), top: heights.indexOf(highest) };
}

/** The kilometre that climbs the most: its first and last step, and how many metres it goes up. */
export function steepestKilometre(steps: Step[]) {
  let steepest = { from: 0, to: 0, metres: 0 };
  let to = 0;
  steps.forEach(([, , km, metres], from) => {
    while (to < steps.length - 1 && steps[to + 1][2] - km <= 1) to++;
    const climb = steps[to][3] - metres;
    if (climb > steepest.metres) steepest = { from, to, metres: climb };
  });
  return steepest;
}
