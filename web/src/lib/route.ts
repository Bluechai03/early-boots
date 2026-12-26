import type { ElevationPoint, RouteMap } from "./strapi";

export type Point = [x: number, y: number];

/** The route in the map picture's own pixels. */
export const linePoints = ({ image, line }: RouteMap): Point[] =>
  line.map(([across, down]) => [(across / 100) * image.width, (down / 100) * image.height]);

export const toPoints = (points: Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

export function bounds(points: Point[]) {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

const between = (from: number, to: number, share: number) => from + (to - from) * share;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Where someone is on the map after a share of the route, from 0 to 1. */
export function pointAt(points: Point[], share: number): Point {
  const along = clamp(share, 0, 1) * (points.length - 1);
  const index = Math.min(Math.floor(along), points.length - 2);
  const [a, b] = [points[index], points[index + 1]];
  return [between(a[0], b[0], along - index), between(a[1], b[1], along - index)];
}

export function heightAt(elevation: ElevationPoint[], km: number) {
  const next = elevation.findIndex((point) => point.km >= km);
  if (next < 1) return elevation.at(next)!.metres;
  const [a, b] = [elevation[next - 1], elevation[next]];
  return between(a.metres, b.metres, (km - a.km) / (b.km - a.km || 1));
}

/** The part of the map picture to show, so the whole route fits a box of this shape. */
export function frame(points: Point[], picture: { width: number; height: number }, shape: number) {
  const { left, right, top, bottom } = bounds(points);
  let width = Math.max((right - left) * 1.24, (bottom - top) * 1.24 * shape);
  width = Math.min(width, picture.width, picture.height * shape);
  const height = width / shape;
  return {
    x: clamp((left + right - width) / 2, 0, picture.width - width),
    y: clamp((top + bottom - height) / 2, 0, picture.height - height),
    width,
    height,
  };
}

type Box = { x: number; y: number; width: number; height: number };

/** The corner of the view with the fewest points in it, such as "bottom left". */
export function quietCorner(points: Point[], view: Box, size: { width: number; height: number }) {
  const inCorner = (corner: string) =>
    points.filter(([x, y]) => {
      const across = corner.includes("left") ? x - view.x : view.x + view.width - x;
      const down = corner.includes("top") ? y - view.y : view.y + view.height - y;
      return across < size.width && down < size.height;
    }).length;
  const corners = ["bottom left", "bottom right", "top left", "top right"];
  return corners.toSorted((a, b) => inCorner(a) - inCorner(b))[0];
}
