import type { Metadata } from "next";
import { HomeStage } from "@/components/home-stage";
import { Sections } from "@/components/sections";
import { dirhams, nextDate } from "@/lib/format";
import { getGuides, getHomepage, getTrips, type Trip } from "@/lib/strapi";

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
      <HomeStage
        headline={homepage.headline}
        intro={introOf(trips)}
        choicesTitle={homepage.choicesTitle}
        choices={homepage.choices}
        trips={trips}
      />
      <Sections sections={homepage.sections} trips={trips} guides={guides} />
    </main>
  );
}

const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

/** "Four guided hikes, from AED 150 a person." It always matches the hikes in Strapi. */
function introOf(trips: Trip[]) {
  if (trips.length === 0) return "There are no dates yet. We add new ones every month.";
  const hikes = `${NUMBERS[trips.length] ?? trips.length} guided ${trips.length === 1 ? "hike" : "hikes"}`;
  return `${hikes}, from ${dirhams(Math.min(...trips.map(({ priceAed }) => priceAed)))} a person.`;
}
