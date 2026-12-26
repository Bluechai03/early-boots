"use client";

import { useState } from "react";
import type { Trip } from "@/lib/strapi";
import { HikeCard } from "./hike-card";
import styles from "./hike-list.module.css";

const ALL = "All";
const CHOICES = [ALL, "Easy", "Moderate", "Hard"];

export function HikeList({ trips }: { trips: Trip[] }) {
  const [level, setLevel] = useState(ALL);
  const shown = trips.filter((trip) => level === ALL || trip.level === level);

  return (
    <>
      <div className={styles.filters} role="group" aria-label="Show one level">
        {CHOICES.map((choice) => (
          <button key={choice} type="button" aria-pressed={choice === level} onClick={() => setLevel(choice)}>
            {choice}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p>There are no dates here yet. We add new ones every month.</p>}

      <ul className={styles.list}>
        {shown.map((trip) => (
          <li key={trip.documentId} id={trip.slug}>
            <HikeCard trip={trip} sizes="(min-width: 80rem) 39rem, (min-width: 44rem) 50vw, 100vw" />
          </li>
        ))}
      </ul>
    </>
  );
}
