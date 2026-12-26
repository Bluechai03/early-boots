import Link from "next/link";
import { clock, longDate } from "@/lib/format";
import type { Trip } from "@/lib/strapi";
import styles from "./dates-table.module.css";

/** Every coming date of every hike, soonest first. */
export function DatesTable({ trips }: { trips: Trip[] }) {
  const rows = trips
    .flatMap((trip) => trip.departures.map((departure) => ({ trip, departure })))
    .toSorted((a, b) => a.departure.date.localeCompare(b.departure.date));
  return (
    <ul className={styles.dates}>
      {rows.map(({ trip, departure }) => (
        <li key={`${trip.documentId}-${departure.id}`} data-level={trip.level} data-full={departure.isFull}>
          <Link href={`/hikes/${trip.slug}`}>
            <span>
              {longDate(departure.date)}, {clock(trip.startTime)}
            </span>
            <strong>{trip.title}</strong>
            <span className={styles.level}>{trip.level}</span>
            <span className={styles.price}>{departure.isFull ? "Full" : `AED ${trip.priceAed}`}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
