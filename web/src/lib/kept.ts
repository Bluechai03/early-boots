"use client";

import { useSyncExternalStore } from "react";
import type { MapColours } from "@/map/renderer";
import { CHOICES, FIRST_OUTFIT, type Outfit, type OutfitPart } from "./outfits";

/** What this browser remembers for the visitor. Nothing here is sent anywhere. */
type Kept = {
  outfit: Outfit;
  colours: MapColours;
  /** The names of the things in the bag. */
  packed: string[];
  /** The label of the kind of hike they chose. */
  choice: string | null;
};

const NAME = "early-boots";
const FIRST: Kept = { outfit: FIRST_OUTFIT, colours: "height", packed: [], choice: null };
const listeners = new Set<() => void>();
let kept: Kept | null = null;

/** Someone can change what is stored, and older versions of the site stored other things. */
function read(): Kept {
  try {
    const stored = JSON.parse(localStorage.getItem(NAME) ?? "{}") as Partial<Kept>;
    const outfit = { ...FIRST_OUTFIT };
    for (const part of Object.keys(CHOICES) as OutfitPart[]) {
      const colour = stored.outfit?.[part];
      if (colour && colour in CHOICES[part]) outfit[part] = colour;
    }
    return {
      outfit,
      colours: stored.colours === "steepness" || stored.colours === "natural" ? stored.colours : "height",
      packed: Array.isArray(stored.packed) ? stored.packed.filter((name) => typeof name === "string") : [],
      choice: typeof stored.choice === "string" ? stored.choice : null,
    };
  } catch {
    return FIRST;
  }
}

const now = () => (kept ??= read());

export function keep(change: Partial<Kept>) {
  kept = { ...now(), ...change };
  try {
    localStorage.setItem(NAME, JSON.stringify(kept));
  } catch {
    // Without storage, the choices last until the page is closed.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useKept = () => useSyncExternalStore(subscribe, now, () => FIRST);
