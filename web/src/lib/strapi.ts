import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { draftMode } from "next/headers";
import { readTerrain, type Step, stepsFromHeights, type Terrain } from "./route";

export type Guide = { documentId: string; name: string; slug: string; photo: StrapiImage | null };

type ElevationPoint = { km: number; metres: number };

export type StrapiImage = {
  url: string;
  width: number;
  height: number;
  alternativeText: string | null;
  focalPoint: { x: number; y: number } | null;
};

export type Photo = {
  id: number;
  image: StrapiImage;
  caption: string;
  credit: string | null;
  creditUrl: string | null;
};

export type Item = {
  id: number;
  picture: "Water" | "Hat" | "Shoes" | "Snacks";
  name: string;
  note: string | null;
};

export type Departure = { id: number; date: string; going: number; left: number };

type StoredTrip = {
  documentId: string;
  title: string;
  slug: string;
  level: "Easy" | "Moderate" | "Hard";
  emirate: string;
  area: string | null;
  photo: Photo | null;
  photos: Photo[];
  summary: string;
  startTime: string;
  hours: number;
  priceAed: number;
  /** How many people can join, without the guide. */
  groupSize: number;
  meetingPoint: string;
  /** Lists with one thing on each line. */
  included: string | null;
  notIncluded: string | null;
  whatToBring: Item[];
  /** In the order the editor chose, with the lead guide first. */
  guides: Guide[];
  departures: Omit<Departure, "left">[];
  elevation: ElevationPoint[];
  map: { terrain: unknown } | null;
};

export type Trip = Omit<StoredTrip, "map" | "departures" | "included" | "notIncluded"> & {
  included: string[];
  notIncluded: string[];
  departures: Departure[];
  /** The route, from the 3D map or from the heights an editor typed in. */
  steps: Step[] | null;
  terrain: Terrain | null;
};

/** One part of the homepage. Editors choose which ones to show, and in what order. */
export type Section = { id: number; title: string } & (
  | { __component: "section.hikes" | "section.climbs" | "section.guides" }
  | { __component: "section.questions"; questions: { id: number; question: string; answer: string }[] }
  | { __component: "section.text"; text: string }
);

/** A button that suggests one hike. */
export type Choice = {
  id: number;
  picture: "Mountain" | "Dam" | "Palms" | "Boots" | "Lake";
  label: string;
  reason: string;
  trip: { slug: string } | null;
};

export type Homepage = {
  headline: string;
  choicesTitle: string | null;
  choices: Choice[];
  sections: Section[];
  seo: { title: string; description: string };
};

type Status = "draft" | "published";

/** Every cached Strapi read carries this tag, so one webhook call refreshes them all. */
export const CONTENT_TAG = "strapi";

async function read<T>(path: string, params: Record<string, string>, status: Status): Promise<T> {
  "use cache";
  cacheTag(CONTENT_TAG);

  // Without an address for Strapi, the website shows the sample content. That's how the public demo runs.
  if (!process.env.STRAPI_URL) {
    cacheLife("hours");
    const { sampleAnswer } = await import("./sample");
    return sampleAnswer(path, params) as T;
  }
  cacheLife("days");

  const query = new URLSearchParams({ ...params, status });
  const response = await fetch(`${process.env.STRAPI_URL}/api/${path}?${query}`, {
    headers: { Authorization: `Bearer ${process.env.STRAPI_API_TOKEN}` },
  });
  if (!response.ok) {
    throw new Error(`Strapi answered ${response.status} for /api/${path}`);
  }
  const { data } = await response.json();
  return data;
}

async function currentStatus(): Promise<Status> {
  const { isEnabled } = await draftMode();
  return isEnabled ? "draft" : "published";
}

/** Today's date in the UAE. Cached for an hour, so finished hikes drop off without anyone editing them. */
async function today() {
  "use cache";
  cacheLife("hours");
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(new Date());
}

const TRIP_PARTS = {
  "populate[guides][populate]": "photo",
  "populate[departures]": "true",
  "populate[elevation]": "true",
  "populate[whatToBring]": "true",
  "populate[photo][populate]": "image",
  "populate[photos][populate]": "image",
  "populate[map]": "true",
};

const HOMEPAGE_PARTS = {
  "populate[seo]": "true",
  "populate[choices][populate][trip][fields][0]": "slug",
  "populate[sections][on][section.hikes][populate]": "*",
  "populate[sections][on][section.climbs][populate]": "*",
  "populate[sections][on][section.guides][populate]": "*",
  "populate[sections][on][section.questions][populate]": "*",
  "populate[sections][on][section.text][populate]": "*",
};

const lines = (text: string | null) => (text ?? "").split("\n").map((line) => line.trim()).filter(Boolean);

/** Keeps only the dates people can still join, soonest first, and gets the route ready to draw. */
function tidy({ map, ...trip }: StoredTrip, now: string): Trip {
  const land = map && readTerrain(map.terrain);
  return {
    ...trip,
    included: lines(trip.included),
    notIncluded: lines(trip.notIncluded),
    steps: land ? land.steps : stepsFromHeights(trip),
    terrain: land ? land.terrain : null,
    departures: trip.departures
      .filter(({ date }) => date > now)
      .map((departure) => ({ ...departure, left: Math.max(0, trip.groupSize - departure.going) }))
      .toSorted((a, b) => a.date.localeCompare(b.date)),
  };
}

export async function getHomepage() {
  return read<Homepage>("homepage", HOMEPAGE_PARTS, await currentStatus());
}

export async function getGuides() {
  return read<Guide[]>("guides", { sort: "name", populate: "photo", "pagination[pageSize]": "100" }, await currentStatus());
}

export async function getTrips() {
  const [trips, now] = await Promise.all([
    read<StoredTrip[]>("trips", { ...TRIP_PARTS, "pagination[pageSize]": "100" }, await currentStatus()),
    today(),
  ]);
  return trips.map((trip) => tidy(trip, now));
}

export async function getTrip(slug: string) {
  const [[trip], now] = await Promise.all([
    read<StoredTrip[]>("trips", { ...TRIP_PARTS, "filters[slug][$eq]": slug }, await currentStatus()),
    today(),
  ]);
  return trip ? tidy(trip, now) : null;
}

/** For generateStaticParams, which runs at build time without a request. */
export async function getPublishedSlugs() {
  const trips = await read<Pick<StoredTrip, "slug">[]>(
    "trips",
    { "fields[0]": "slug", "pagination[pageSize]": "100" },
    "published",
  );
  return trips.map(({ slug }) => slug);
}
