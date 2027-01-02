import type { Outfit } from "@/lib/outfits";
import { LAST_STEP, type Step, stepAt } from "@/lib/route";
import { type Person, rgb } from "./renderer";

const SHOES = "#6b4022";
const painted = new Map<string, Float32Array>();

export type Walker = { outfit: Outfit; step: number };

/** The guide walks down the middle. Companions keep their lane even when they pass. */
export function storyGroup(steps: Step[], walkers: Walker[]): Person[] {
  const people: Person[] = [];
  for (const [index, walker] of walkers.entries()) {
    const at = Math.max(0, Math.min(LAST_STEP, walker.step));
    const [x, y] = stepAt(steps, at);
    const [ax, ay] = stepAt(steps, Math.max(0, at - 0.8));
    const [bx, by] = stepAt(steps, Math.min(LAST_STEP, at + 0.8));
    const facing = -Math.atan2(bx - ax, by - ay);
    const side = index % 2 ? -1 : 1;
    const dx = Math.cos(facing) * side;
    const dy = Math.sin(facing) * side;
    // At a bend two lanes can meet. Move out just far enough to clear each neighbour.
    const gap = 1.65;
    let offset = Math.ceil(index / 2) * gap;
    for (let pass = 0; pass < index; pass++) {
      for (const other of people) {
        const across = (other.x - x) * dx + (other.y - y) * dy;
        const along = (other.y - y) * dx - (other.x - x) * dy;
        if (Math.hypot(across - offset, along) < gap) {
          offset = across + Math.sqrt(gap ** 2 - along ** 2) + 0.001;
        }
      }
    }
    people.push({ x: x + offset * dx, y: y + offset * dy, facing, colours: coloursOf(walker.outfit) });
  }
  return people;
}

function coloursOf({ hat, shirt, bag, trousers, skin }: Outfit) {
  const colours = [hat, shirt, bag, trousers, skin, SHOES];
  const key = colours.join();
  if (!painted.has(key)) painted.set(key, new Float32Array(colours.flatMap(rgb)));
  return painted.get(key)!;
}

/** The people on the route. Each one walks a little behind the last, and at the start they wait in rows. */
export function groupOnRoute(steps: Step[], step: number, outfits: Outfit[], gap: number): Person[] {
  let at = step;
  return outfits.map((outfit, index) => {
    for (let behind = 0; index > 0 && at > 0 && behind < gap; ) {
      const [x, y] = stepAt(steps, at);
      at = Math.max(0, at - 0.25);
      const [nextX, nextY] = stepAt(steps, at);
      behind += Math.hypot(x - nextX, y - nextY);
    }
    const [x, y] = stepAt(steps, at);
    const [aheadX, aheadY] = stepAt(steps, Math.min(LAST_STEP, at + 0.8));
    const [behindX, behindY] = stepAt(steps, Math.max(0, at - 0.8));
    const waiting = at <= 0 && index > 0;
    return {
      x: x + (waiting ? ((index % 4) - 1.5) * 0.8 : 0),
      y: y + (waiting ? Math.floor(index / 4) * 0.9 + 0.6 : 0),
      facing: -Math.atan2(aheadX - behindX, aheadY - behindY),
      colours: coloursOf(outfit),
    };
  });
}
