import type { Step, Terrain } from "@/lib/route";
import type { Sun } from "./sun";

/** The edges of the map stand this many blocks above nothing. */
const BASE = 3;
/** Marks a block that isn't on the route. */
export const OFF_ROUTE = 255;

/** The ground of one hike as a grid of blocks, north at the top. */
export class Land {
  readonly columns: number;
  readonly rows: number;
  readonly levels: number;
  readonly heights: Uint8Array;
  /** The distance from corner to corner, in blocks. */
  readonly span: number;
  /** For each block, the step of the route that crosses it first. */
  readonly route: Uint8Array;

  constructor(
    readonly terrain: Terrain,
    steps: Step[],
  ) {
    const { columns, rows } = terrain;
    this.columns = columns;
    this.rows = rows;
    this.levels = terrain.levels;
    this.heights = Uint8Array.from(terrain.heights, (letter) => parseInt(letter, 36));
    this.span = Math.hypot(columns, rows);
    this.route = new Uint8Array(columns * rows).fill(OFF_ROUTE);
    for (let step = 0; step < steps.length - 1; step++) {
      const [a, b] = [steps[step], steps[step + 1]];
      for (let share = 0; share < 1; share += 0.2) {
        const cell = this.cell(a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share);
        if (this.route[cell] === OFF_ROUTE) this.route[cell] = step;
      }
    }
  }

  cell(x: number, y: number) {
    const inside = (value: number, size: number) => Math.max(0, Math.min(size - 1, Math.floor(value)));
    return inside(y, this.rows) * this.columns + inside(x, this.columns);
  }

  heightAt(x: number, y: number) {
    return this.heights[this.cell(x, y)];
  }

  /** How much sun reaches a block, from 0 to 1. It looks from the block towards the sun for higher ground. */
  sunlight(cell: number, sun: Sun) {
    if (sun.up <= 0) return 0;
    const { columns, rows, heights, terrain } = this;
    const flat = Math.hypot(sun.east, sun.north);
    const [right, down] = [sun.east / flat, -sun.north / flat];
    const blockHeight = (terrain.highest - terrain.lowest) / terrain.levels;
    const rise = ((sun.up / flat) * terrain.blockMetres) / blockHeight;
    const far = Math.min(90, Math.ceil(terrain.levels / rise));
    const [x, y] = [cell % columns, Math.floor(cell / columns)];
    const from = heights[cell] + 0.6;
    let light = 1;
    for (let away = 1; away <= far && light > 0; away++) {
      const [i, j] = [Math.round(x + right * away), Math.round(y + down * away)];
      if (i < 0 || j < 0 || i >= columns || j >= rows) break;
      light = Math.min(light, from + away * rise - heights[j * columns + i]);
    }
    return Math.max(0, light);
  }

  /**
   * The faces people can see, for WebGL: the top of each block, and each side that is higher than the
   * block next to it. Every corner takes 16 bytes: its place, its block, colours, side and route step.
   */
  mesh() {
    const { columns, rows, heights, terrain } = this;
    const water = new Set(terrain.water);
    const most = columns * rows * 5;
    const buffer = new ArrayBuffer(most * 64);
    const [places, bytes] = [new Int16Array(buffer), new Uint8Array(buffer)];
    const triangles = new Uint32Array(most * 6);
    let corner = 0;
    let index = 0;

    const face = (corners: [number, number, number][], cell: number, side: number) => {
      const step = this.route[cell];
      const facts = [
        cell % columns,
        Math.floor(cell / columns),
        Math.min(11, Math.floor((heights[cell] * 12) / this.levels)),
        Number(terrain.slopes[cell]),
        side,
        step,
        step === OFF_ROUTE && water.has(cell) ? 1 : 0,
      ];
      triangles.set([0, 1, 2, 0, 2, 3].map((offset) => corner + offset), index);
      index += 6;
      for (const place of corners) {
        places.set(place, corner * 8);
        bytes.set(facts, corner * 16 + 8);
        corner++;
      }
    };
    /** The top of a block, or nothing outside the map. */
    const top = (x: number, y: number) =>
      x < 0 || y < 0 || x >= columns || y >= rows ? 0 : heights[y * columns + x] + BASE;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const cell = y * columns + x;
        const [h, X, Y] = [top(x, y), x + 1, y + 1];
        face([[x, h, y], [X, h, y], [X, h, Y], [x, h, Y]], cell, 0);
        const south = top(x, Y);
        if (south < h) face([[x, h, Y], [X, h, Y], [X, south, Y], [x, south, Y]], cell, 1);
        const east = top(X, y);
        if (east < h) face([[X, h, y], [X, h, Y], [X, east, Y], [X, east, y]], cell, 2);
        const north = top(x, y - 1);
        if (north < h) face([[x, h, y], [X, h, y], [X, north, y], [x, north, y]], cell, 3);
        const west = top(x - 1, y);
        if (west < h) face([[x, h, y], [x, h, Y], [x, west, Y], [x, west, y]], cell, 4);
      }
    }
    return { corners: bytes.subarray(0, corner * 16), triangles: triangles.subarray(0, index) };
  }
}
