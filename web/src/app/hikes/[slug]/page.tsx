import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Level } from "@/components/level";
import { Ridge } from "@/components/ridge";
import { clock, longDate, routeFacts } from "@/lib/format";
import { getPublishedSlugs, getTrip } from "@/lib/strapi";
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
      <Suspense fallback={<p className="wrap">Loading the hike…</p>}>
        <Hike params={params} />
      </Suspense>
    </main>
  );
}

async function Hike({ params }: Pick<Props, "params">) {
  const trip = await getTrip((await params).slug);
  if (!trip) notFound();
  const { km, highest, climb } = routeFacts(trip.elevation);

  return (
    <article>
      <header className={styles.header}>
        <div className="wrap">
          <Link href="/#hikes">All hikes</Link>
          <h1>{trip.title}</h1>
          <p className={styles.summary}>{trip.summary}</p>
        </div>
        <Ridge
          elevation={trip.elevation}
          className={styles.ridge}
          label={`Height along the route. It starts at ${trip.elevation[0].metres} metres and reaches ${highest} metres.`}
        />
        <div className={styles.scale}>
          <p className="wrap">
            <span>Start</span>
            <span>Highest point {highest} m</span>
            <span>{km} km</span>
          </p>
        </div>
      </header>

      <div className={`${styles.body} wrap`}>
        <div className={styles.story}>
          <p>{trip.description}</p>
          <section>
            <h2>What to bring</h2>
            <p>{trip.whatToBring}</p>
          </section>
          <section>
            <h2>Where we meet</h2>
            <p>{trip.meetingPoint}</p>
          </section>
          {trip.guide && (
            <section>
              <h2>Your guide, {trip.guide.name}</h2>
              <p>{trip.guide.bio}</p>
            </section>
          )}
        </div>

        <aside className={styles.side} aria-label="Dates and facts">
          <h2>Dates</h2>
          {trip.departures.length === 0 && <p>There are no dates yet. We add new ones every month.</p>}
          <ul className={styles.dates}>
            {trip.departures.map(({ id, date, isFull }) => (
              <li key={id}>
                <span>{longDate(date)}</span>
                <strong>{isFull ? "Full" : "Space left"}</strong>
              </li>
            ))}
          </ul>
          <dl className={styles.facts}>
            <Fact label="Level">
              <Level level={trip.level} />
            </Fact>
            <Fact label="Start">{clock(trip.startTime)}</Fact>
            <Fact label="Time">About {trip.hours} hours</Fact>
            <Fact label="Climb">{climb} m</Fact>
            <Fact label="Emirate">{trip.emirate}</Fact>
            <Fact label="Price">AED {trip.priceAed}</Fact>
          </dl>
        </aside>
      </div>
    </article>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
