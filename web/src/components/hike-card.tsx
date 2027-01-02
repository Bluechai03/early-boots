import Link from "next/link";
import { dirhams, hoursLong, kilometres, longDate, nextDate, placesLeft } from "@/lib/format";
import { routeFacts } from "@/lib/route";
import type { Trip } from "@/lib/strapi";
import styles from "./hike-card.module.css";
import { Picture } from "./picture";

export function HikeCards({ trips }: { trips: Trip[] }) {
  return (
    <ul className={styles.cards}>
      {trips.map((trip) => (
        <li key={trip.documentId}>
          <HikeCard trip={trip} />
        </li>
      ))}
    </ul>
  );
}

/** "Salma Rahal", or "Salma Rahal and 1 other". */
function leadAndOthers([lead, ...rest]: Trip["guides"]) {
  if (rest.length === 0) return lead.name;
  return `${lead.name} and ${rest.length === 1 ? "1 other" : `${rest.length} others`}`;
}

function HikeCard({ trip }: { trip: Trip }) {
  const { slug, title, level, hours, photo, steps, priceAed, departures, guides } = trip;
  const next = nextDate(trip)!;
  const others = departures.length - 1;
  const facts = [level, steps && kilometres(routeFacts(steps).km), hoursLong(hours)].filter(Boolean);
  return (
    <Link href={`/hikes/${slug}`} className={styles.card}>
      <div className={styles.photo}>
        {photo && <Picture image={photo.image} sizes="(min-width: 900px) 25vw, (min-width: 620px) 50vw, 100vw" alt="" />}
      </div>
      <div className={styles.text}>
        <p>{longDate(next.date)}</p>
        <h3>{title}</h3>
        <p>{facts.join(", ")}</p>
        {guides.length > 0 && <p>{leadAndOthers(guides)}</p>}
        {others > 0 && <p>{others === 1 ? "1 more date" : `${others} more dates`}</p>}
        <p className={styles.last}>
          {next.left > 0 ? <span>{placesLeft(next.left)}</span> : <span className="full">Full</span>}
          <b>{dirhams(priceAed)}</b>
        </p>
      </div>
    </Link>
  );
}
