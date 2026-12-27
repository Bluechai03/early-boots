import type { Metadata } from "next";
import { MapPicture } from "@/components/map-picture";
import { Prints } from "@/components/prints";
import { RouteLine } from "@/components/route-line";
import { Sections } from "@/components/sections";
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
            {homepage.sections.some(({ __component }) => __component === "section.hikes") && (
              <a href="#hikes" className="button">
                See the next hikes
              </a>
            )}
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

      <Sections sections={homepage.sections} announcement={homepage.announcement} trips={trips} guides={guides} />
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
