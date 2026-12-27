import Link from "next/link";
import type { Guide, Section, Trip } from "@/lib/strapi";
import { Climbs } from "./climbs";
import { DatesTable } from "./dates-table";
import { HikeList } from "./hike-list";
import { Morning } from "./morning";
import { PackingList } from "./packing-list";
import { PhotoStrip } from "./photo-strip";
import { Picture } from "./picture";
import { Prints } from "./prints";
import { Terrain } from "./terrain";
import styles from "./sections.module.css";

type Content = { announcement: string | null; trips: Trip[]; guides: Guide[] };

/** The part of the homepage that editors build in Strapi, in the order they chose. */
export function Sections({ sections, ...content }: Content & { sections: Section[] }) {
  // The links at the top of the site lead to these two, so each one is shown once.
  const once = new Set<string>();
  const shown = sections.filter(({ __component: type }) => {
    if (type !== "section.hikes" && type !== "section.guides") return true;
    return !once.has(type) && once.add(type);
  });
  return shown.map((section) => <One key={`${section.__component}-${section.id}`} section={section} {...content} />);
}

function One({ section, announcement, trips, guides }: Content & { section: Section }) {
  switch (section.__component) {
    case "section.hikes":
      return (
        <section id="hikes" className="section wrap">
          <div className={styles.heading}>
            <h2>{section.title}</h2>
            {announcement && <p>{announcement}</p>}
          </div>
          <HikeList trips={trips} />
        </section>
      );

    case "section.dates":
      if (trips.length === 0) return null;
      return (
        <section className={`${styles.compare} section wrap`} aria-label={section.title}>
          <div className={styles.panel}>
            <h2>{section.title}</h2>
            <DatesTable trips={trips} />
          </div>
          <div className={styles.panel}>
            <h2>{section.climbsTitle}</h2>
            <Climbs trips={trips} />
          </div>
        </section>
      );

    case "section.photos":
      return <PhotoStrip photos={section.photos} />;

    case "section.morning": {
      const trip = trips.find(({ slug }) => slug === section.trip?.slug);
      if (!trip || trip.stops.length === 0) return null;
      return (
        <section className="section teal terrain">
          <Terrain image={trip.map?.image} />
          <div className={`${styles.morning} wrap`}>
            <div>
              <h2>{section.title}</h2>
              {section.text && <p>{section.text}</p>}
              <Morning trip={trip} />
            </div>
            {trip.photos.length > 0 && (
              <Prints photos={trip.photos} className={styles.prints} sizes="(min-width: 60rem) 34rem, 60vw" />
            )}
          </div>
        </section>
      );
    }

    case "section.questions":
      if (section.questions.length === 0) return null;
      return (
        <section className={`${styles.know} section wrap`}>
          <div>
            <h2>{section.title}</h2>
            {section.text && <p>{section.text}</p>}
            {section.questions.map(({ id, question, answer }) => (
              <details key={id}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
          {section.bring.length > 0 && (
            <div className={styles.panel}>
              <h2>{section.bringTitle ?? "What to bring"}</h2>
              <PackingList items={section.bring} />
            </div>
          )}
        </section>
      );

    case "section.guides":
      return (
        <section id="guides" className="sun terrain">
          <Terrain image={trips.find(({ map }) => map)?.map?.image} />
          <div className={styles.team}>
            {section.photo && (
              <div className={styles.people}>
                <Picture image={section.photo.image} sizes="(min-width: 60rem) 50vw, 100vw" />
              </div>
            )}
            <div className={styles.names}>
              <h2>{section.title}</h2>
              <ul className={styles.guides}>
                {guides.map((guide) => (
                  <li key={guide.documentId}>
                    <h3>{guide.name}</h3>
                    <p>{guide.bio}</p>
                    <Leads trips={trips.filter((trip) => trip.guide?.documentId === guide.documentId)} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      );

    case "section.text":
      return (
        <section className={`${styles.text} section wrap`}>
          <h2>{section.title}</h2>
          <p>{section.text}</p>
        </section>
      );

    // A section made in Strapi that the website doesn't know yet.
    default:
      return null;
  }
}

/** Links to the hikes someone leads, in the colour of each level. */
function Leads({ trips }: { trips: Trip[] }) {
  if (trips.length === 0) return null;
  return (
    <p className={styles.leads}>
      {trips.map((trip) => (
        <Link key={trip.documentId} href={`/hikes/${trip.slug}`} data-level={trip.level}>
          {trip.title}
        </Link>
      ))}
    </p>
  );
}
