"use client";

import { useState } from "react";
import { routeFacts, type Step, stepAt, LAST_STEP } from "@/lib/route";
import styles from "./climbs.module.css";

const COLOURS = ["#ffdc2e", "#ff7fb0", "#ff5a3c", "#35c3e8", "#7fd6a3", "#ff8a3c"];
const [WIDTH, HEIGHT] = [1000, 400];

export type Climb = { slug: string; title: string; steps: Step[] };

/** How far up someone is after a number of km, or nothing when they have finished. */
function climbedAfter(steps: Step[], km: number) {
  const { km: total, lowest } = routeFacts(steps);
  if (km > total) return null;
  return Math.max(0, Math.round(stepAt(steps, (km / total) * LAST_STEP)[3] - lowest));
}

/** Every climb from the side, at the same scale. */
export function Climbs({ climbs }: { climbs: Climb[] }) {
  const [hidden, setHidden] = useState<string[]>([]);
  const [km, setKm] = useState(3);

  const drawings = climbs.map(({ slug, title, steps }, index) => {
    const { km: length, highest, lowest } = routeFacts(steps);
    return { slug, title, steps, colour: COLOURS[index % COLOURS.length], length, lowest, climb: highest - lowest };
  });
  const longest = Math.max(...drawings.map(({ length }) => length));
  // A little room above the highest climb.
  const most = Math.max(...drawings.map(({ climb }) => climb)) * 1.05;
  const x = (distance: number) => (distance / longest) * WIDTH;
  const y = (climbed: number) => HEIGHT - (climbed / most) * HEIGHT;
  const marks = [200, 400, 600, 800, 1000].filter((climbed) => climbed < most);
  const distances = [0, 5, 10, 15, 20].filter((distance) => distance <= longest);

  const toggle = (slug: string) => {
    if (hidden.includes(slug)) setHidden(hidden.filter((other) => other !== slug));
    // One climb always stays.
    else if (hidden.length < climbs.length - 1) setHidden([...hidden, slug]);
  };

  return (
    <div className={styles.climbs}>
      <div className={styles.chart}>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
          {marks.map((climbed) => (
            <line key={climbed} x1="0" x2={WIDTH} y1={y(climbed)} y2={y(climbed)} />
          ))}
          {/* The highest climb is drawn first, so it doesn't cover the others. */}
          {drawings
            .filter(({ slug }) => !hidden.includes(slug))
            .toSorted((a, b) => b.climb - a.climb)
            .map(({ slug, steps, colour, length, lowest }) => (
              <polygon
                key={slug}
                fill={colour}
                stroke={colour}
                points={`0,${HEIGHT} ${steps
                  .map((step) => `${x(step[2]).toFixed(1)},${y(step[3] - lowest).toFixed(1)}`)
                  .join(" ")} ${x(length)},${HEIGHT}`}
              />
            ))}
          <rect x={x(km)} width="3" height={HEIGHT} fill="#fff" />
        </svg>
        {marks.map((climbed) => (
          <span key={climbed} style={{ top: `${(y(climbed) / HEIGHT) * 100}%` }}>
            {climbed} m up
          </span>
        ))}
        {distances.map((distance) => (
          <span key={distance} className={styles.distance} style={{ left: `${(x(distance) / WIDTH) * 100}%` }}>
            {distance} km
          </span>
        ))}
      </div>
      <input
        type="range"
        min={0}
        max={longest}
        step={0.1}
        value={km}
        onChange={(event) => setKm(event.target.valueAsNumber)}
        aria-label="Distance walked"
        aria-valuetext={`${km.toFixed(1)} km`}
      />
      <p className={styles.after}>After {km.toFixed(1)} km</p>
      <div className={styles.names}>
        {drawings.map(({ slug, title, steps, colour }) => {
          const climbed = climbedAfter(steps, km);
          return (
            <button
              key={slug}
              type="button"
              aria-pressed={!hidden.includes(slug)}
              style={{ "--colour": colour } as React.CSSProperties}
              onClick={() => toggle(slug)}
            >
              <i />
              <span>{title}</span>
              <b>{climbed === null ? "Finished" : `${climbed} m up`}</b>
            </button>
          );
        })}
      </div>
    </div>
  );
}
