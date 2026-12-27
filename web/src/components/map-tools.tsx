"use client";

import { keep, useKept } from "@/lib/kept";
import type { MapColours } from "@/map/renderer";
import { theScene } from "@/map/scene";
import styles from "./stage.module.css";

const COLOURS: Record<MapColours, { name: string; low: string; high: string; scale: string }> = {
  height: { name: "Height", low: "Low ground", high: "High ground", scale: "#4a1d9a, #a024a4, #f24b68, #ff8638, #ffd85e" },
  steepness: {
    name: "Steepness",
    low: "Flat",
    high: "Very steep",
    scale: "#39b36b 20%, #a5d04f 20% 40%, #ffd43a 40% 60%, #ff8a34 60% 80%, #e02f45 80%",
  },
  natural: { name: "Natural", low: "Low ground", high: "High ground", scale: "#edc872, #74c84c, #3ea84a, #c4813a, #894722" },
};

/** The buttons above an open map, and what its colours mean. */
export function MapTools({ close, onClose }: { close: boolean; onClose: () => void }) {
  const { colours } = useKept();
  return (
    <>
      <div className={styles.tools}>
        <div className={styles.colours} role="group" aria-label="Map colours">
          {(Object.keys(COLOURS) as MapColours[]).map((name) => (
            <button key={name} type="button" className="button" aria-pressed={name === colours} onClick={() => keep({ colours: name })}>
              {COLOURS[name].name}
            </button>
          ))}
        </div>
        <div className={styles.turn}>
          <button type="button" className="button" aria-label="Turn left" onClick={() => theScene().turn(1)}>
            <Icon path="M5 11a7 7 0 1 1 2 6M5 5v6h6" />
          </button>
          <button type="button" className="button" aria-label="Turn right" onClick={() => theScene().turn(-1)}>
            <Icon path="M19 11a7 7 0 1 0-2 6M19 5v6h-6" />
          </button>
          <button type="button" className="button" aria-label="Zoom in on the group" aria-pressed={close} onClick={onClose}>
            <Icon path="M16.5 10.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0M15 15l5 5M8 10.5h5M10.5 8v5" />
          </button>
        </div>
      </div>
      <Legend colours={colours} />
    </>
  );
}

export function Legend({ colours }: { colours: MapColours }) {
  const { low, high, scale } = COLOURS[colours];
  return (
    <p className={styles.legend}>
      <span>{low}</span>
      <i style={{ background: `linear-gradient(90deg, ${scale})` }} />
      <span>{high}</span>
    </p>
  );
}

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={path} />
  </svg>
);
