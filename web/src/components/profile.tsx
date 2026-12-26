import { routeFacts } from "@/lib/format";
import type { ElevationPoint } from "@/lib/strapi";

const WIDTH = 400;
const HEIGHT = 64;

/** The height along a route. Every card uses the same scale, so a big climb looks big. */
export function Profile({ elevation, className }: { elevation: ElevationPoint[]; className?: string }) {
  const { km, highest, lowest } = routeFacts(elevation);
  const scale = Math.max(620, highest - lowest);
  const line = elevation.map(({ km: at, metres }) => {
    const y = HEIGHT * (0.94 - 0.86 * ((metres - lowest) / scale));
    return `${((at / (km || 1)) * WIDTH).toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg className={className} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`0,${HEIGHT} ${line.join(" ")} ${WIDTH},${HEIGHT}`} fill="currentColor" />
    </svg>
  );
}
