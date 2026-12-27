import { kilometres, metres, routeFacts } from "@/lib/format";
import type { Trip } from "@/lib/strapi";
import { Profile } from "./profile";
import styles from "./climbs.module.css";

/** Every route drawn at the same scale, so people can see which one is longer or higher. */
export function Climbs({ trips }: { trips: Trip[] }) {
  const routes = trips
    .map((trip) => ({ trip, ...routeFacts(trip.elevation) }))
    .toSorted((a, b) => a.highest - a.lowest - (b.highest - b.lowest));
  const longest = Math.max(...routes.map(({ km }) => km));
  return (
    <ul className={styles.climbs}>
      {routes.map(({ trip, km, highest, lowest }) => (
        <li key={trip.documentId} data-level={trip.level}>
          <div className={styles.drawing}>
            <div style={{ width: `${(km / longest) * 100}%` }}>
              <Profile elevation={trip.elevation} className={styles.profile} />
            </div>
          </div>
          <p>
            <strong>{trip.title}</strong>
            <span>
              {kilometres(km)}, {metres(highest - lowest)} from lowest to highest
            </span>
          </p>
        </li>
      ))}
    </ul>
  );
}
