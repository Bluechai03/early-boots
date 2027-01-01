"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { kilometres, nextDate } from "@/lib/format";
import { keep, useKept } from "@/lib/kept";
import { routeFacts, type Step, type Terrain } from "@/lib/route";
import type { Homepage, Trip } from "@/lib/strapi";
import { type Drawn, MOST_MAPS, theScene, type View } from "@/map/scene";
import { dayOfYear, skyAt, sunAt } from "@/map/sun";
import { Legend } from "./map-tools";
import { PixelPicture } from "./pixel-picture";
import styles from "./stage.module.css";

/** The maps on the homepage are lit as they are at 8:25 am. */
const MORNING = 505;

type MappedTrip = Trip & { terrain: Terrain; steps: Step[] };
const hasMap = (trip: Trip): trip is MappedTrip => trip.terrain !== null && trip.steps !== null;

type Props = Pick<Homepage, "headline" | "choicesTitle" | "choices"> & { intro: string; trips: Trip[] };

/** The top of the homepage: the hikes as 3D maps, and buttons that suggest one of them. */
export function HomeStage({ headline, intro, choicesTitle, choices: allChoices, trips }: Props) {
  const kept = useKept();
  const choices = allChoices.filter(({ trip }) => trips.some(({ slug }) => slug === trip?.slug));
  const chosen = choices.find(({ label }) => label === kept.choice);
  const shown = chosen ?? choices.at(0);
  const mapped = trips.filter(hasMap).slice(0, MOST_MAPS);

  return (
    <section className={`${styles.stage} ${styles.home}`} style={{ background: skyAt(-5).background }}>
      <div className={styles.intro}>
        <h1>{headline}</h1>
        <p>{intro}</p>
        {shown && (
          <>
            <h2 id="kinds">{choicesTitle}</h2>
            <div className={styles.choices} role="group" aria-labelledby="kinds">
              {choices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  className="button"
                  aria-pressed={choice === shown}
                  onClick={() => keep({ choice: choice.label })}
                >
                  <PixelPicture name={choice.picture} />
                  {choice.label}
                </button>
              ))}
            </div>
            {/* Every answer is in the box, one on top of the other, so the box never changes size. */}
            <div className={styles.answer}>
              {choices.map((choice) => (
                <div key={choice.id} data-shown={choice === shown}>
                  <h3>{trips.find(({ slug }) => slug === choice.trip!.slug)!.title}</h3>
                  <p>{choice.reason}</p>
                  <Link href={`/hikes/${choice.trip!.slug}`} className="button main">
                    Open this hike
                  </Link>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      {mapped.length > 0 && <HomeMaps trips={mapped} chosen={chosen?.trip?.slug} />}
    </section>
  );
}

function HomeMaps({ trips, chosen }: { trips: MappedTrip[]; chosen: string | undefined }) {
  const router = useRouter();
  const { colours } = useKept();
  const host = useRef<HTMLDivElement>(null);
  const tags = useRef(new Map<string, HTMLAnchorElement>());
  const [no3D, setNo3D] = useState(false);

  const view: View = {
    kind: "all",
    picked: trips.some(({ slug }) => slug === chosen) ? chosen! : null,
    hikes: trips.map((trip) => ({ ...trip, sun: sunAt(dayOfYear(nextDate(trip)!.date), MORNING, trip.terrain) })),
  };

  const label = ({ camera, height }: Drawn) => {
    for (const [slug, tag] of tags.current) {
      const at = camera(slug);
      if (!at) continue;
      // Under the map, but never against the bottom edge.
      const below = Math.min(at.y + at.span * at.scale * 0.3, height - tag.offsetHeight - 16);
      tag.style.transform = `translate(-50%, 0) translate(${at.x.toFixed(1)}px, ${below.toFixed(1)}px)`;
      tag.style.visibility = "visible";
    }
  };
  const open = useEffectEvent(() =>
    theScene().open(
      {
        host: host.current!,
        onDraw: label,
        onTapHike: (slug) => router.push(`/hikes/${slug}`),
        onNo3D: () => setNo3D(true),
      },
      view,
      colours,
    ),
  );
  useEffect(() => open(), []);
  const show = useEffectEvent(() => theScene().show(view, true));
  useEffect(() => show(), [chosen, trips]);

  return (
    <div className={styles.view} data-flat={no3D}>
      <div ref={host} className={styles.canvas} role="img" aria-label="3D maps of the hikes" />
      {no3D && <p className={styles.message}>This browser can’t show the 3D maps. You can still open every hike.</p>}
      <div className={styles.tags}>
        {trips.map(({ slug, title, level, steps }) => (
          <Link
            key={slug}
            href={`/hikes/${slug}`}
            className={`${styles.tag} button`}
            ref={(tag) => {
              if (tag) tags.current.set(slug, tag);
              return () => void tags.current.delete(slug);
            }}
          >
            <b>{title}</b>
            {kilometres(routeFacts(steps).km)}, {level.toLowerCase()}
          </Link>
        ))}
      </div>
      <Legend colours={colours} />
    </div>
  );
}
