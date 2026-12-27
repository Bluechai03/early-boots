import { useId } from "react";
import { LAST_STEP, routeFacts, steepestKilometre, stepAt, type Step } from "@/lib/route";
import styles from "./stage.module.css";

const WIDTH = 400;
const HEIGHT = 100;

/** The climb from the side. The part already walked is yellow, and the steepest kilometre has a red edge. */
export function HeightChart({ steps, step }: { steps: Step[]; step: number }) {
  const id = useId();
  const { km: total, highest, lowest } = routeFacts(steps);
  const across = (at: number) => (stepAt(steps, at)[2] / total) * WIDTH;
  const line = steps
    .map(([, , km, metres]) => {
      const up = (metres - lowest) / (highest - lowest || 1);
      return `${((km / total) * WIDTH).toFixed(1)},${(96 - up * 88).toFixed(1)}`;
    })
    .join(" ");
  const hill = `0,${HEIGHT} ${line} ${WIDTH},${HEIGHT}`;
  const steepest = steepestKilometre(steps);
  const here = across(Math.min(step, LAST_STEP));

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
      <clipPath id={`${id}-walked`}>
        <rect width={here} height={HEIGHT} />
      </clipPath>
      <clipPath id={`${id}-steepest`}>
        <rect x={across(steepest.from)} width={across(steepest.to) - across(steepest.from)} height={HEIGHT} />
      </clipPath>
      <polygon className={styles.hill} points={hill} />
      <polygon className={styles.walked} points={hill} clipPath={`url(#${id}-walked)`} />
      <polyline className={styles.steepest} points={line} clipPath={`url(#${id}-steepest)`} />
      <rect className={styles.here} x={here - 1.5} width="3" height={HEIGHT} />
    </svg>
  );
}
