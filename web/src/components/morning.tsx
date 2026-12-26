import { clock, routeFacts } from "@/lib/format";
import type { Trip } from "@/lib/strapi";
import styles from "./morning.module.css";

/** "06:00:00" and 1.4 hours later becomes "7:20 am", to the nearest ten minutes. */
function later(start: string, hours: number) {
  const [h, m] = start.split(":").map(Number);
  const total = Math.round((h * 60 + m + hours * 60) / 10) * 10;
  return clock(`${Math.floor(total / 60)}:${total % 60}`);
}

/** The stops of one hike with the time the group gets there. The times assume an even pace. */
export function Morning({ trip }: { trip: Trip }) {
  const { km } = routeFacts(trip.elevation);
  return (
    <ol className={styles.morning}>
      {trip.stops.map((stop) => (
        <li key={stop.id}>
          <b>{later(trip.startTime, (stop.km / (km || 1)) * trip.hours)}</b>
          <strong>{stop.title}</strong>
          <span>{stop.text}</span>
        </li>
      ))}
      <li>
        <b>{later(trip.startTime, trip.hours)}</b>
        <strong>Back at the cars</strong>
        <span>The hike ends where it started.</span>
      </li>
    </ol>
  );
}
