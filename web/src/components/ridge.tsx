import { routeFacts } from "@/lib/format";
import type { ElevationPoint } from "@/lib/strapi";
import styles from "./ridge.module.css";

const WIDTH = 1000;
const HEIGHT = 300;

/** A route's height profile, drawn from the points entered in Strapi. */
export function Ridge({ elevation, label, className }: { elevation: ElevationPoint[]; label?: string; className?: string }) {
  const { km, highest } = routeFacts(elevation);
  const lowest = Math.min(...elevation.map(({ metres }) => metres));
  const x = (value: number) => (value / km) * WIDTH;
  const y = (metres: number) => HEIGHT * (0.92 - 0.88 * ((metres - lowest) / (highest - lowest || 1)));
  const line = elevation.map((point) => `${x(point.km).toFixed(1)},${y(point.metres).toFixed(1)}`).join(" ");

  return (
    <svg
      className={`${styles.ridge} ${className ?? ""}`}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <polygon points={`0,${HEIGHT} ${line} ${WIDTH},${HEIGHT}`} />
      <polyline points={line} />
    </svg>
  );
}
