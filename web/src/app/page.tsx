import type { Metadata } from "next";
import Link from "next/link";
import { HikeList } from "@/components/hike-list";
import { Ridge } from "@/components/ridge";
import { clock, longDate, routeFacts } from "@/lib/format";
import { getGuides, getHomepage, getTrips, type Trip } from "@/lib/strapi";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getHomepage();
  return { title: { absolute: seo.title }, description: seo.description };
}

/** The soonest hike that still has space. */
function findNextHike(trips: Trip[]) {
  return trips
    .flatMap((trip) => trip.departures.filter(({ isFull }) => !isFull).map(({ date }) => ({ trip, date })))
    .toSorted((a, b) => a.date.localeCompare(b.date))
    .at(0);
}

export default async function Home() {
  const [homepage, trips, guides] = await Promise.all([getHomepage(), getTrips(), getGuides()]);
  const next = findNextHike(trips);

  return (
    <main>
      <section className={styles.hero}>
        <div className={`${styles.heroText} wrap`}>
          <h1>{homepage.headline}</h1>
          <p className={styles.intro}>{homepage.intro}</p>
          <a href="#hikes" className="button">
            See the next hikes
          </a>
        </div>
        {next && (
          <>
            <Ridge elevation={next.trip.elevation} className={styles.heroRidge} />
            <div className={styles.next}>
              <p className="wrap">
                <span>
                  That line is our next hike with space:{" "}
                  <Link href={`/hikes/${next.trip.slug}`}>{next.trip.title}</Link>, {longDate(next.date)} at{" "}
                  {clock(next.trip.startTime)}.
                </span>{" "}
                <span>
                  {routeFacts(next.trip.elevation).km} km, up to {routeFacts(next.trip.elevation).highest} m.
                </span>
              </p>
            </div>
          </>
        )}
      </section>

      <section id="hikes" className={`${styles.section} wrap`}>
        <div className={styles.heading}>
          <h2>Next hikes</h2>
          {homepage.announcement && <p>{homepage.announcement}</p>}
        </div>
        <HikeList trips={trips} />
      </section>

      <section className={styles.firstHike}>
        <div className="wrap">
          <h2>{homepage.firstHikeTitle}</h2>
          <p>{homepage.firstHikeText}</p>
        </div>
      </section>

      <section id="guides" className={`${styles.section} wrap`}>
        <h2>Your guides</h2>
        <ul className={styles.guides}>
          {guides.map((guide) => (
            <li key={guide.documentId}>
              <h3>{guide.name}</h3>
              <p>{guide.bio}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
