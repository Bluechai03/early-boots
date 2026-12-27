"use client";

import { addTransitionType, startTransition, useState, ViewTransition } from "react";
import type { Trip } from "@/lib/strapi";
import { HikeCard } from "./hike-card";
import styles from "./hike-list.module.css";

const ALL = "All";
const CHOICES = [ALL, "Easy", "Moderate", "Hard"];

/** Cards move only when the level changes, not when someone goes to another page. */
const ON_LEVEL = { level: "auto", default: "none" };

export function HikeList({ trips }: { trips: Trip[] }) {
  const [level, setLevel] = useState(ALL);
  const shown = trips.filter((trip) => level === ALL || trip.level === level);

  const choose = (choice: string) =>
    startTransition(() => {
      addTransitionType("level");
      setLevel(choice);
    });

  return (
    <>
      {trips.length > 0 && (
        <div className={styles.filters} role="group" aria-label="Show one level">
          {CHOICES.map((choice) => (
            <button key={choice} type="button" aria-pressed={choice === level} onClick={() => choose(choice)}>
              {choice}
            </button>
          ))}
        </div>
      )}

      <div role="status">
        {shown.length === 0 && (
          <div className={styles.empty}>
            <p>There are no dates here yet. We add new ones every month.</p>
            {trips.length > 0 && (
              <button type="button" className="button" onClick={() => choose(ALL)}>
                Show all hikes
              </button>
            )}
          </div>
        )}
      </div>

      <ul className={styles.list}>
        {shown.map((trip) => (
          <ViewTransition key={trip.documentId} enter={ON_LEVEL} exit={ON_LEVEL} update={ON_LEVEL} default="none">
            <li id={trip.slug}>
              <HikeCard trip={trip} sizes="(min-width: 80rem) 39rem, (min-width: 44rem) 50vw, 100vw" />
            </li>
          </ViewTransition>
        ))}
      </ul>
    </>
  );
}
