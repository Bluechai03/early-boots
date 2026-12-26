import { type Point, toPoints } from "@/lib/route";

/** The red route with a white edge, drawn over a map picture. */
export function RouteLine({ points, width }: { points: Point[]; width: number }) {
  const line = { points: toPoints(points), fill: "none", strokeLinejoin: "round", strokeLinecap: "round" } as const;
  return (
    <>
      <polyline {...line} stroke="#fff" strokeWidth={width * 1.8} />
      <polyline {...line} stroke="var(--red)" strokeWidth={width} />
    </>
  );
}
