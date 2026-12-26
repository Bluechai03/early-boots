"use client";

import { useEffect, useRef, useState } from "react";
import { kilometres, metres, routeFacts } from "@/lib/format";
import { frame, heightAt, linePoints, type Point, pointAt, quietCorner } from "@/lib/route";
import type { ElevationPoint, RouteMap, Stop } from "@/lib/strapi";
import { MapPicture } from "./map-picture";
import { RouteLine } from "./route-line";
import styles from "./walk.module.css";

const STEPS = 200;
const CHART = { width: 1000, height: 150 };

type Props = { title: string; map: RouteMap | null; elevation: ElevationPoint[]; stops: Stop[] };

/** The route on a map and as a height chart. Both show the same place along the way. */
export function Walk({ title, map, elevation, stops }: Props) {
  const { km: total } = routeFacts(elevation);
  const [km, setKm] = useState(stops[1]?.km ?? 0);
  const walking = useRef(0);
  useEffect(() => () => cancelAnimationFrame(walking.current), []);

  const jumpTo = (to: number) => {
    cancelAnimationFrame(walking.current);
    setKm(to);
  };

  /** Moves along the path to a stop, unless the person asked for less motion. */
  const walkTo = (to: number) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return jumpTo(to);
    cancelAnimationFrame(walking.current);
    let start = 0;
    const duration = Math.min(900, 350 + (Math.abs(to - km) / total) * 1200);
    const step = (now: number) => {
      start ||= now;
      const done = Math.min(1, (now - start) / duration);
      setKm(km + (to - km) * (done < 0.5 ? 2 * done ** 2 : 1 - (2 - 2 * done) ** 2 / 2));
      if (done < 1) walking.current = requestAnimationFrame(step);
    };
    walking.current = requestAnimationFrame(step);
  };

  const share = km / (total || 1);
  const height = heightAt(elevation, km);
  const here = `${kilometres(km)} from the start, ${metres(height)} high`;
  // Tiny rounding differences shouldn't leave the stop someone just tapped unmarked.
  const current = stops.findLast((stop) => stop.km <= km + 0.01);

  const readout = (
    <p className={styles.readout}>
      <strong>{kilometres(km)}</strong> {metres(height)} high
    </p>
  );

  return (
    <div className={styles.walk} data-map={map !== null}>
      {map ? <RoutePicture title={title} map={map} elevation={elevation} share={share} readout={readout} /> : readout}
      <div className={styles.chart}>
        <Chart elevation={elevation} share={share} height={height} />
        <input
          type="range"
          min={0}
          max={STEPS}
          value={Math.round(share * STEPS)}
          onChange={(event) => jumpTo((event.target.valueAsNumber / STEPS) * total)}
          aria-label="Move along the route"
          aria-valuetext={here}
        />
        <p>
          <span>Start</span>
          <span>Drag along the route</span>
          <span>{kilometres(total)}</span>
        </p>
      </div>
      {stops.length > 0 && (
        <ol className={styles.stops}>
          {stops.map((stop) => (
            <li key={stop.id}>
              <button type="button" aria-current={stop === current} onClick={() => walkTo(stop.km)}>
                <b>{kilometres(stop.km)}</b>
                <span>
                  <strong>{stop.title}</strong>
                  {stop.text}
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

type RoutePictureProps = Omit<Props, "stops" | "map"> & { map: RouteMap; share: number; readout: React.ReactNode };

function RoutePicture({ title, map, elevation, share, readout }: RoutePictureProps) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 640, height: 600 });
  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect: { width, height } }]) => {
      if (width && height) setSize({ width, height });
    });
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const points = linePoints(map);
  const view = frame(points, map.image, size.width / size.height);
  /** One screen pixel, measured on the map picture. */
  const pixel = view.width / size.width;
  const { km: total, highest } = routeFacts(elevation);
  const top = pointAt(points, elevation.find((point) => point.metres === highest)!.km / (total || 1));
  const [x, y] = pointAt(points, share);

  // The labels stick out from their points, so those corners are the worst place for the readout.
  const busy = [...points, ...Array<Point>(points.length).fill(points[0]), ...Array<Point>(points.length).fill(top)];
  const corner = quietCorner(busy, view, { width: 170 * pixel, height: 130 * pixel });

  return (
    <div ref={box} className={styles.map} data-corner={corner}>
      <svg viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} role="img" aria-label={`Map of ${title}`}>
        <MapPicture image={map.image} shownAt={640} />
        <RouteLine points={points} width={5 * pixel} />
        <Flag at={points[0]} text="Start" pixel={pixel} edge={view.x + view.width} below />
        <Flag at={top} text="Highest point" pixel={pixel} edge={view.x + view.width} />
        <circle cx={x} cy={y} r={12 * pixel} fill="var(--sun)" stroke="var(--ink)" strokeWidth={4 * pixel} />
      </svg>
      {readout}
    </div>
  );
}

type FlagProps = { at: Point; text: string; pixel: number; edge: number; below?: boolean };

/** A label next to a point. It moves to the left side when there is no room on the right. */
function Flag({ at: [x, y], text, pixel, edge, below }: FlagProps) {
  const width = text.length * 7.4 + 18;
  const left = x + (width + 14) * pixel < edge ? 12 : -12 - width;
  return (
    <g transform={`translate(${x} ${y}) scale(${pixel})`}>
      <rect x={left} y={below ? 8 : -34} width={width} height="26" fill="#fff" />
      <text x={left + width / 2} y={below ? 26 : -16} textAnchor="middle">
        {text}
      </text>
      <circle r="7" fill="#fff" stroke="var(--ink)" strokeWidth="4" />
    </g>
  );
}

function Chart({ elevation, share, height }: { elevation: ElevationPoint[]; share: number; height: number }) {
  const { km: total, highest, lowest } = routeFacts(elevation);
  const y = (value: number) => CHART.height * (0.94 - 0.86 * ((value - lowest) / (highest - lowest || 1)));
  const line = elevation.map((point) => `${(point.km / (total || 1)) * CHART.width},${y(point.metres)}`).join(" ");
  const area = `0,${CHART.height} ${line} ${CHART.width},${CHART.height}`;

  return (
    <div className={styles.drawing} style={{ "--share": share, "--top": y(height) / CHART.height } as React.CSSProperties}>
      {["ahead", "done"].map((part) => (
        <svg
          key={part}
          className={styles[part]}
          viewBox={`0 0 ${CHART.width} ${CHART.height}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon points={area} fill="#fff" />
        </svg>
      ))}
      <span className={styles.dot} />
    </div>
  );
}
