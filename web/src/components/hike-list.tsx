"use client";

import Link from "next/link";
import { useState } from "react";
import { clock, routeFacts, shortDate, weekday } from "@/lib/format";
import type { Trip } from "@/lib/strapi";
import { Level } from "./level";
import { Ridge } from "./ridge";
import styles from "./hike-list.module.css";

const ALL = "All levels";
const CHOICES = [ALL, "Easy", "Moderate", "Hard"];

export function HikeList({ trips }: { trips: Trip[] }) {
  const [level, setLevel] = useState(ALL);
  const dates = trips
    .filter((trip) => level === ALL || trip.level === level)
    .flatMap((trip) => trip.departures.map((departure) => ({ trip, departure })))
    .toSorted((a, b) => a.departure.date.localeCompare(b.departure.date));

  return (
    <>
      <div className={styles.filters} role="group" aria-label="Show one level">
        {CHOICES.map((choice) => (
          <button key={choice} type="button" aria-pressed={choice === level} onClick={() => setLevel(choice)}>
            {choice}
          </button>
        ))}
      </div>

      {dates.length === 0 && <p>There are no dates here yet. We add new ones every month.</p>}

      <ul className={styles.list}>
        {dates.map(({ trip, departure }) => (
          <li key={departure.id}>
            <Link href={`/hikes/${trip.slug}`} className={styles.hike}>
              <span className={styles.date}>
                <span>{weekday(departure.date)}</span>
                <strong>{shortDate(departure.date)}</strong>
              </span>
              <span className={styles.name}>
                <strong>{trip.title}</strong>
                <span>
                  {trip.emirate}
                  {trip.guide && `, with ${trip.guide.name}`}
                </span>
              </span>
              <Ridge elevation={trip.elevation} className={styles.ridge} />
              <span className={styles.facts}>
                <Level level={trip.level} />
                <span>
                  {routeFacts(trip.elevation).km} km, from {clock(trip.startTime)}
                </span>
              </span>
              <span className={styles.price}>{departure.isFull ? "Full" : `AED ${trip.priceAed}`}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
