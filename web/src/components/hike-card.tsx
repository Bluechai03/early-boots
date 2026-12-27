"use client";

import { getImageProps } from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { preload } from "react-dom";
import { clock, kilometres, longDate, metres, nextDate, routeFacts } from "@/lib/format";
import { bounds, linePoints } from "@/lib/route";
import type { RouteMap, Trip } from "@/lib/strapi";
import { MapPicture } from "./map-picture";
import { HERO_SIZES, Picture } from "./picture";
import { Profile } from "./profile";
import { RouteLine } from "./route-line";
import styles from "./hike-card.module.css";

/** Starts loading the hike page's large photo as soon as someone is about to open it. */
function loadLargePhoto({ photo }: Trip) {
  if (!photo) return;
  const { props } = getImageProps({ src: photo.image.url, alt: "", fill: true, sizes: HERO_SIZES });
  preload(props.src, { as: "image", imageSrcSet: props.srcSet, imageSizes: props.sizes, fetchPriority: "high" });
  if (photo.image.formats?.thumbnail) preload(photo.image.formats.thumbnail.url, { as: "image" });
}

export function HikeCard({ trip, sizes }: { trip: Trip; sizes: string }) {
  const { km, highest } = routeFacts(trip.elevation);
  const next = nextDate(trip);
  const others = trip.departures.length - 1;

  return (
    // The full prefetch lets the hike page appear at once.
    <Link
      href={`/hikes/${trip.slug}`}
      prefetch
      className={styles.card}
      data-level={trip.level}
      onPointerEnter={() => loadLargePhoto(trip)}
      onFocus={() => loadLargePhoto(trip)}
    >
      <ViewTransition name={`photo-${trip.slug}`} share="photo" default="none">
        <div className={styles.photo}>{trip.photo && <Picture image={trip.photo.image} sizes={sizes} />}</div>
      </ViewTransition>
      {trip.map && <MiniMap map={trip.map} />}
      <div className={styles.name}>
        <p>{next && `${longDate(next.date)}${next.isFull ? " (full)" : ""}`}</p>
        <h3>{trip.title}</h3>
      </div>
      <div className={styles.facts}>
        <dl>
          <Fact label="Level">{trip.level}</Fact>
          <Fact label="Distance">{kilometres(km)}</Fact>
          <Fact label="Highest point">{metres(highest)}</Fact>
        </dl>
        <Profile elevation={trip.elevation} className={styles.profile} />
        <p>
          <span>
            {clock(trip.startTime)}, about {trip.hours} h
          </span>
          <span>AED {trip.priceAed}</span>
        </p>
        {others > 0 && <p className={styles.others}>{others === 1 ? "1 more date" : `${others} more dates`}</p>}
      </div>
    </Link>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function MiniMap({ map }: { map: RouteMap }) {
  const points = linePoints(map);
  const { left, right, top, bottom } = bounds(points);
  const size = Math.max(right - left, bottom - top) * 1.42;
  return (
    <svg
      className={styles.map}
      viewBox={`${(left + right - size) / 2} ${(top + bottom - size) / 2} ${size} ${size}`}
      aria-hidden="true"
    >
      <MapPicture image={map.image} shownAt={320} />
      <RouteLine points={points} width={size * 0.028} />
    </svg>
  );
}
