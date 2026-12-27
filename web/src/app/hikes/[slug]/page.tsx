import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { DateBar } from "@/components/date-bar";
import { Facts } from "@/components/facts";
import { HikeCard } from "@/components/hike-card";
import { PackingList } from "@/components/packing-list";
import { HERO_SIZES, Picture } from "@/components/picture";
import { Prints } from "@/components/prints";
import { Terrain } from "@/components/terrain";
import { Walk } from "@/components/walk";
import { clock, kilometres, longDate, metres, nextDate, place, routeFacts } from "@/lib/format";
import { getPublishedSlugs, getTrip, getTrips } from "@/lib/strapi";
import styles from "./page.module.css";

type Props = PageProps<"/hikes/[slug]">;

export async function generateStaticParams() {
  return (await getPublishedSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const trip = await getTrip((await params).slug);
  return trip ? { title: trip.title, description: trip.summary } : {};
}

export default function HikePage({ params }: Props) {
  return (
    <main>
      <Suspense fallback={<Loading />}>
        <Hike params={params} />
      </Suspense>
    </main>
  );
}

/** The top of a hike page, for the moment before a hike that isn't saved yet arrives. */
function Loading() {
  return (
    <div className={styles.header}>
      <div className={styles.photo} />
      <div className="wrap">
        <p className={styles.title}>Loading the hike…</p>
      </div>
    </div>
  );
}

async function Hike({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [trip, allTrips] = await Promise.all([getTrip(slug), getTrips()]);
  if (!trip) notFound();
  const { km, highest } = routeFacts(trip.elevation);
  const next = nextDate(trip);
  const others = allTrips.filter((other) => other.slug !== slug && other.departures.length > 0).slice(0, 3);

  return (
    <article data-level={trip.level}>
      <header className={styles.header}>
        <ViewTransition name={`photo-${slug}`} share="photo" default="none">
          <div className={styles.photo}>{trip.photo && <Picture image={trip.photo.image} sizes={HERO_SIZES} first />}</div>
        </ViewTransition>
        <div className="wrap">
          <div className={styles.title} style={{ viewTransitionName: "hike-title" }}>
            <p>{place(trip)}</p>
            <h1>{trip.title}</h1>
            <p>
              {next && `${longDate(next.date)}, ${clock(trip.startTime)}${next.isFull ? " (full)" : ""}. `}
              <span>
                <b>AED {trip.priceAed}</b> per person
              </span>
            </p>
            {next && (
              <a href="#dates" className={`${styles.toDates} button`}>
                See dates
              </a>
            )}
          </div>
        </div>
      </header>

      <Facts
        facts={[
          { value: trip.level, label: "level" },
          { value: kilometres(km), label: "distance" },
          { value: metres(highest), label: "highest point" },
          { value: `${trip.hours} h`, label: "time" },
        ]}
      />

      <section className={`${styles.about} section wrap`} aria-label="About this hike">
        <div>
          <p className={styles.summary}>{trip.summary}</p>
          <p className={styles.description}>{trip.description}</p>
          <aside id="dates" className={styles.dates} aria-labelledby="dates-title">
            <h2 id="dates-title">Dates</h2>
            {trip.departures.length === 0 && <p>There are no dates yet. We add new ones every month.</p>}
            <ul>
              {trip.departures.map(({ id, date, isFull }) => (
                <li key={id} data-full={isFull}>
                  <span>{longDate(date)}</span>
                  <span>{isFull ? "Full" : "Space left"}</span>
                </li>
              ))}
            </ul>
            <p>This is a demo, so you can’t book here.</p>
          </aside>
        </div>
        {trip.photos.length > 0 && (
          <Prints photos={trip.photos} sizes="(min-width: 60rem) 26rem, 64vw" />
        )}
      </section>

      <section className="section teal terrain">
        <Terrain image={trip.map?.image} />
        <div className="wrap">
          <h2>The route</h2>
          <Walk title={trip.title} map={trip.map} elevation={trip.elevation} stops={trip.stops} />
        </div>
      </section>

      <div className={`${styles.plan} section wrap`}>
        <section>
          <h2>Meet and bring</h2>
          <p>
            Meeting time: {clock(trip.startTime)}
            <br />
            Meeting point: {trip.meetingPoint}
          </p>
          <PackingList items={trip.whatToBring} />
        </section>
        {trip.guide && (
          <section className={styles.guide}>
            <h2>Your guide</h2>
            <h3>{trip.guide.name}</h3>
            <p>{trip.guide.bio}</p>
          </section>
        )}
      </div>

      {others.length > 0 && (
        <section className="section wrap">
          <h2>Other hikes</h2>
          <ul className={styles.others}>
            {others.map((other) => (
              <li key={other.documentId}>
                <HikeCard trip={other} sizes="(min-width: 60rem) 33vw, 100vw" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {next && (
        <DateBar
          date={longDate(next.date)}
          price={`AED ${trip.priceAed}${next.isFull ? ", full" : ""}`}
          datesId="dates"
        />
      )}
    </article>
  );
}
