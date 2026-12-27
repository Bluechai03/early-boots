import type { Outfit } from "@/lib/outfits";
import { LAST_STEP, type Step, stepAt } from "@/lib/route";
import { type Person, rgb } from "./renderer";

const SHOES = "#6b4022";
const painted = new Map<string, Float32Array>();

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
