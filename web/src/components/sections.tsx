import Link from "next/link";
import { guideOutfit } from "@/lib/outfits";
import type { Guide, Section, Trip } from "@/lib/strapi";
import { Climbs } from "./climbs";
import { GuideFace } from "./guide-face";
import { HikeCards } from "./hike-card";
import styles from "./sections.module.css";

type Content = { trips: Trip[]; guides: Guide[] };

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

function One({ section, trips, guides }: Content & { section: Section }) {
  switch (section.__component) {
    case "section.hikes":
      return (
        <section id="hikes" className={styles.hikes}>
          <div className="wrap">
            <h2>{section.title}</h2>
            {trips.length > 0 ? <HikeCards trips={trips} /> : <p>There are no dates yet. We add new ones every month.</p>}
          </div>
        </section>
      );

    case "section.climbs": {
      const climbs = trips.flatMap(({ slug, title, steps }) => (steps ? [{ slug, title, steps }] : []));
      if (climbs.length === 0) return null;
      return (
        <section className={styles.climbs}>
          <div className="wrap">
            <h2>{section.title}</h2>
            <Climbs climbs={climbs} />
          </div>
        </section>
      );
    }

    case "section.guides":
      return (
        <section id="guides" className={styles.guides}>
          <div className="wrap">
            <h2>{section.title}</h2>
            <ul>
              {guides.map((guide, index) => (
                <li key={guide.documentId}>
                  <GuideFace guide={guide} outfit={guideOutfit(index)} />
                  <div>
                    <h3>{guide.name}</h3>
                    {trips
                      .filter((trip) => trip.guides.some(({ documentId }) => documentId === guide.documentId))
                      .map(({ slug, title, level }) => (
                        <Link key={slug} href={`/hikes/${slug}`} className="button">
                          {title}, {level.toLowerCase()}
                        </Link>
                      ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      );

    case "section.questions":
      if (section.questions.length === 0) return null;
      return (
        <section className={styles.words}>
          <div className="wrap">
            <h2>{section.title}</h2>
            {section.questions.map(({ id, question, answer }) => (
              <details key={id}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      );

    case "section.text":
      return (
        <section className={styles.words}>
          <div className="wrap">
            <h2>{section.title}</h2>
            <p>{section.text}</p>
          </div>
        </section>
      );

    // A section made in Strapi that the website doesn't know yet.
    default:
      return null;
  }
}
