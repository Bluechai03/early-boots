import type { Metadata } from "next";
import { HikeList } from "@/components/hike-list";
import { MapPicture } from "@/components/map-picture";
import { Prints } from "@/components/prints";
import { RouteLine } from "@/components/route-line";
import { nextDate } from "@/lib/format";
import { linePoints } from "@/lib/route";
import { getGuides, getHomepage, getTrips, type Trip } from "@/lib/strapi";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getHomepage();
  return { title: { absolute: seo.title }, description: seo.description };
}

export default async function Home() {
  const [homepage, allTrips, guides] = await Promise.all([getHomepage(), getTrips(), getGuides()]);
  const trips = allTrips
    .filter(({ departures }) => departures.length > 0)
    .toSorted((a, b) => nextDate(a)!.date.localeCompare(nextDate(b)!.date));

  return (
    <main>
      <section className={styles.hero}>
        <HeroMap trip={trips.find(({ map }) => map)} />
        <Prints photos={homepage.photos} className={styles.prints} sizes="(min-width: 44rem) 25rem, 50vw" />
        <div className="wrap">
          <div className={styles.title}>
            <h1>{homepage.headline}</h1>
            <p>{homepage.intro}</p>
            <a href="#hikes" className="button">
              See the next hikes
            </a>
          </div>
        </div>
      </section>

      {homepage.facts.length > 0 && (
        <section className={styles.facts} aria-label="In short">
          <ul className="wrap">
            {homepage.facts.map(({ id, value, label }) => (
              <li key={id}>
                <strong>{value}</strong> {label}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="hikes" className="section wrap">
        <h2>Next hikes</h2>
        {homepage.announcement && <p className={styles.announcement}>{homepage.announcement}</p>}
        <HikeList trips={trips} />
      </section>

      <section className="section teal">
        <div className={`${styles.first} wrap`}>
          <h2>{homepage.firstHikeTitle}</h2>
          <p>{homepage.firstHikeText}</p>
        </div>
      </section>

      <section id="guides" className="section sun">
        <div className="wrap">
          <h2>Your guides</h2>
          <ul className={styles.guides}>
            {guides.map((guide) => (
              <li key={guide.documentId}>
                <h3>{guide.name}</h3>
                <p>{guide.bio}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}

function HeroMap({ trip }: { trip?: Trip }) {
  if (!trip?.map) return null;
  const { image } = trip.map;
  return (
    <svg
      className={styles.map}
      viewBox={`0 0 ${image.width} ${image.height}`}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`Map of the ${trip.title} route`}
    >
      <MapPicture image={image} shownAt={960} />
      <RouteLine points={linePoints(trip.map)} width={9} />
    </svg>
  );
}
