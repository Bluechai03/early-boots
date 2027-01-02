"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { clock, kilometres, metres, minutesOf, nextDate } from "@/lib/format";
import { useKept } from "@/lib/kept";
import { GROUP, guideOutfit } from "@/lib/outfits";
import { LAST_STEP, routeFacts, steepestKilometre, stepAt, type Step } from "@/lib/route";
import type { Trip } from "@/lib/strapi";
import { Land } from "@/map/land";
import { type Drawn, theScene, type View } from "@/map/scene";
import { dayOfYear, skyAt, type Sun, sunAt, sunriseAt } from "@/map/sun";
import { BookingPanel } from "./booking-panel";
import { HeightChart } from "./height-chart";
import { MapTools } from "./map-tools";
import styles from "./stage.module.css";
import { useWalk } from "./use-walk";

/** For the sun over a hike without a map. */
const HAJAR_MOUNTAINS = { latitude: 25.3, longitude: 56.2 };

type Props = {
  trip: Trip;
  /** Where each guide of the hike is in the list of all guides, which decides what they wear. The lead guide is first. */
  guideIndexes: number[];
  another: { slug: string; label: string } | null;
};

/** The top of a hike page: the map with the group on it, the height chart, and the panel with the facts. */
export function HikeStage({ trip, guideIndexes, another }: Props) {
  const { terrain, steps } = trip;
  const { outfit, colours } = useKept();
  const [departureId, setDepartureId] = useState(nextDate(trip)?.id);
  const departure = trip.departures.find(({ id }) => id === departureId) ?? nextDate(trip);
  const [wanted, setWanted] = useState(1);
  const places = Math.min(wanted, departure?.left ?? 0);
  const walk = useWalk(steps ? routeFacts(steps).top * 0.42 : 0);

  const where = terrain ?? HAJAR_MOUNTAINS;
  const start = minutesOf(trip.startTime);
  const day = departure ? dayOfYear(departure.date) : 1;
  const here = steps && stepAt(steps, walk.step);
  const minutes = start + (here ? here[4] : 0);
  const sun = useMemo(() => sunAt(day, minutes, where), [day, minutes, where]);
  const sky = skyAt(sun.degrees);

  const [lead = 0] = guideIndexes;
  const outfits = useMemo(
    () => [guideOutfit(lead), ...Array<typeof outfit>(places).fill(outfit), ...GROUP.slice(0, departure?.going ?? 0)],
    [lead, places, outfit, departure?.going],
  );

  return (
    <section
      className={`${styles.stage} ${styles.hike}`}
      style={{ background: sky.background, "--stars": sky.stars } as React.CSSProperties}
      data-map={terrain !== null}
    >
      {/* On a computer the name is in the panel, which is beside the map. */}
      <h1 className={styles.name}>{trip.title}</h1>
      {terrain && steps && (
        <HikeMap trip={trip} terrain={terrain} steps={steps} step={walk.step} sun={sun} outfits={outfits} colours={colours} onWalkTo={walk.to} />
      )}
      {steps && here && (
        <div className={styles.route}>
          <Readout trip={trip} here={here} minutes={minutes} sun={sun} day={day} />
          <div className={styles.chart}>
            <HeightChart steps={steps} step={walk.step} />
            <input
              type="range"
              min={0}
              max={LAST_STEP}
              value={Math.round(walk.step)}
              onChange={(event) => walk.jump(event.target.valueAsNumber)}
              aria-label="Your place on the route"
              aria-valuetext={`${clock(roundTo5(minutes))}, ${kilometres(here[2])}, ${metres(here[3])} high`}
            />
          </div>
          <Jumps steps={steps} start={start} sunrise={sunriseAt(day, where)} walk={walk} />
        </div>
      )}
      <BookingPanel
        trip={trip}
        departure={departure}
        onDeparture={setDepartureId}
        places={places}
        onPlaces={setWanted}
        outfits={outfits}
        guideIndexes={guideIndexes}
        another={another}
      />
    </section>
  );
}

const roundTo5 = (minutes: number) => Math.round(minutes / 5) * 5;

type ReadoutProps = { trip: Trip; here: Step; minutes: number; sun: Sun; day: number };

/** The time, distance, height and light at the group's place on the route. */
function Readout({ trip: { terrain, steps }, here: [x, y, km, height], minutes, sun, day }: ReadoutProps) {
  const land = useMemo(() => terrain && steps && new Land(terrain, steps), [terrain, steps]);
  const light = () => {
    if (minutes < sunriseAt(day, terrain ?? HAJAR_MOUNTAINS) - 22) return "Dark";
    if (sun.degrees < 0) return "Getting light";
    if (!land) return "After sunrise";
    return land.sunlight(land.cell(x, y), sun) > 0.43 ? "In the sun" : "In the shade";
  };
  return (
    <p className={styles.readout}>
      <b>{clock(roundTo5(minutes))}</b> <b>{km.toFixed(1)} km</b> <b>{metres(height)} high</b> <b>{light()}</b>
    </p>
  );
}

type JumpsProps = { steps: Step[]; start: number; sunrise: number; walk: ReturnType<typeof useWalk> };

function Jumps({ steps, start, sunrise, walk }: JumpsProps) {
  const atSunrise = steps.findIndex(([, , , , minutes]) => start + minutes >= sunrise + 3);
  return (
    <div className={styles.jumps}>
      <button type="button" className={`${styles.play} button`} aria-pressed={walk.playing} onClick={walk.toggle}>
        {walk.playing ? "Stop" : "Walk"}
      </button>
      <button type="button" className="button" onClick={() => walk.to(routeFacts(steps).top)}>
        Highest point
      </button>
      <button type="button" className="button" onClick={() => walk.to(steepestKilometre(steps).to)}>
        Steepest part
      </button>
      {start < sunrise && atSunrise > 0 && (
        <button type="button" className="button" onClick={() => walk.to(atSunrise)}>
          Sunrise, {clock(sunrise)}
        </button>
      )}
    </div>
  );
}

type OneHike = Extract<View, { kind: "one" }>;

type HikeMapProps = {
  trip: Trip;
  terrain: NonNullable<Trip["terrain"]>;
  steps: Step[];
  step: number;
  sun: Sun;
  outfits: OneHike["outfits"];
  colours: ReturnType<typeof useKept>["colours"];
  onWalkTo: (step: number) => void;
};

function HikeMap({ trip: { slug, title }, terrain, steps, step, sun, outfits, colours, onWalkTo }: HikeMapProps) {
  const host = useRef<HTMLDivElement>(null);
  const startPin = useRef<HTMLButtonElement>(null);
  const topPin = useRef<HTMLButtonElement>(null);
  const [close, setClose] = useState(false);
  const [no3D, setNo3D] = useState(false);
  const { top } = routeFacts(steps);

  const view = useMemo<OneHike>(
    () => ({ kind: "one", hike: { slug, terrain, steps }, sun, step, close, outfits }),
    [slug, terrain, steps, sun, step, close, outfits],
  );
  const open = useEffectEvent(() =>
    theScene().open(
      {
        host: host.current!,
        onDraw: (drawn) => placePins(drawn, steps, startPin.current!, topPin.current!),
        onTapRoute: onWalkTo,
        onNo3D: () => setNo3D(true),
      },
      view,
      colours,
    ),
  );
  useEffect(() => open(), []);

  const wasClose = useRef(close);
  useEffect(() => {
    theScene().show(view, wasClose.current !== view.close);
    wasClose.current = view.close;
  }, [view]);
  useEffect(() => theScene().colour(colours), [colours]);

  return (
    <div className={styles.view} data-flat={no3D}>
      <div ref={host} className={styles.canvas} role="img" aria-label={`3D map of ${title}`} />
      <div className={styles.tags}>
        <button ref={startPin} type="button" className={`${styles.pin} button`} onClick={() => onWalkTo(0)}>
          Start
        </button>
        <button ref={topPin} type="button" className={`${styles.pin} button`} onClick={() => onWalkTo(top)}>
          Highest point
        </button>
      </div>
      <MapTools close={close} onClose={() => setClose(!close)} />
      {no3D && <p className={styles.message}>This browser can’t show the 3D map. The height chart still works.</p>}
    </div>
  );
}

/** Puts the two labels next to their places. A label moves below its place when it would hide people or the other label. */
function placePins({ width, height, wide, spot, group }: Drawn, steps: Step[], startPin: HTMLElement, topPin: HTMLElement) {
  const { top } = routeFacts(steps);
  const start = spot(steps[0][0], steps[0][1]);
  const place = (pin: HTMLElement, [x, y]: [number, number], space: number, crowded: boolean) => {
    const people = (from: number, to: number) =>
      group.filter(([left, down]) => Math.abs(left - x) < 66 && down > y + from && down < y + to).length;
    const [above, below] = [people(-70, -12), people(20, 90)];
    // It stays below until that clearly hides more people, so it doesn't jump up and down.
    const better = pin.dataset.below === "true" ? below <= above + 2 : below < above;
    const isBelow = y + 80 < height && (crowded || (above > 0 && better));
    pin.dataset.below = String(isBelow);
    pin.style.transform = `translate(-50%, ${isBelow ? "0" : "-100%"}) translate(${x.toFixed(1)}px, ${(y + (isBelow ? 24 : -space)).toFixed(1)}px)`;
    const outside = x < 10 || x > width - 10 || y < (wide ? 150 : 100) || y > height - 5;
    pin.style.visibility = outside ? "hidden" : "visible";
  };
  const highest = spot(steps[top][0], steps[top][1]);
  place(startPin, start, 34, false);
  place(topPin, highest, 24, Math.abs(start[0] - highest[0]) < 110 && Math.abs(start[1] - highest[1]) < 60);
}
