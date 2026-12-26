import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { draftMode } from "next/headers";

export type Guide = {
  documentId: string;
  name: string;
  slug: string;
  bio: string;
};

export type ElevationPoint = { km: number; metres: number };

export type StrapiImage = {
  url: string;
  width: number;
  height: number;
  alternativeText: string | null;
  focalPoint: { x: number; y: number } | null;
  /** Strapi leaves these out for very small pictures. */
  formats: { thumbnail?: { url: string } } | null;
};

export type Photo = {
  id: number;
  image: StrapiImage;
  caption: string;
  credit: string | null;
  creditUrl: string | null;
};

/** The line is the route as [across, down] percentages of the picture, evenly spaced by distance. */
export type RouteMap = { image: StrapiImage; line: [number, number][] };

export type Stop = { id: number; km: number; title: string; text: string };

export type Item = {
  id: number;
  picture: "Water" | "Hat" | "Shoes" | "Snacks" | "Torch";
  name: string;
  note: string | null;
};

export type Trip = {
  documentId: string;
  title: string;
  slug: string;
  level: "Easy" | "Moderate" | "Hard";
  emirate: string;
  area: string | null;
  photo: Photo | null;
  photos: Photo[];
  summary: string;
  description: string;
  startTime: string;
  hours: number;
  priceAed: number;
  meetingPoint: string;
  whatToBring: Item[];
  guide: Guide | null;
  departures: { id: number; date: string; isFull: boolean }[];
  elevation: ElevationPoint[];
  map: RouteMap | null;
  stops: Stop[];
};

/** One part of the homepage. Editors choose which ones to show, and in what order. */
export type Section = { id: number } & (
  | { __component: "section.hikes"; title: string }
  | { __component: "section.dates"; title: string; climbsTitle: string }
  | { __component: "section.photos"; photos: Photo[] }
  | { __component: "section.morning"; title: string; text: string | null; trip: { slug: string } | null }
  | {
      __component: "section.questions";
      title: string;
      text: string | null;
      questions: { id: number; question: string; answer: string }[];
      bringTitle: string | null;
      bring: Item[];
    }
  | { __component: "section.guides"; title: string; photo: Photo | null }
  | { __component: "section.text"; title: string; text: string }
);

export type Homepage = {
  announcement: string | null;
  headline: string;
  intro: string;
  photos: Photo[];
  facts: { id: number; value: string; label: string }[];
  sections: Section[];
  seo: { title: string; description: string };
};

type Status = "draft" | "published";

/** Every cached Strapi read carries this tag, so one webhook call refreshes them all. */
export const CONTENT_TAG = "strapi";

async function read<T>(path: string, params: Record<string, string>, status: Status): Promise<T> {
  "use cache";
  cacheTag(CONTENT_TAG);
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
  "populate[guide]": "true",
  "populate[departures]": "true",
  "populate[elevation]": "true",
  "populate[whatToBring]": "true",
  "populate[stops]": "true",
  "populate[photo][populate]": "image",
  "populate[photos][populate]": "image",
  "populate[map][populate]": "image",
};

const HOMEPAGE_PARTS = {
  "populate[seo]": "true",
  "populate[facts]": "true",
  "populate[photos][populate]": "image",
  "populate[sections][on][section.hikes][populate]": "*",
  "populate[sections][on][section.dates][populate]": "*",
  "populate[sections][on][section.photos][populate][photos][populate]": "image",
  "populate[sections][on][section.morning][populate][trip][fields][0]": "slug",
  "populate[sections][on][section.questions][populate]": "*",
  "populate[sections][on][section.guides][populate][photo][populate]": "image",
  "populate[sections][on][section.text][populate]": "*",
};

/** The line is typed in as JSON, so a map with a broken one is left out instead of breaking the page. */
const isLine = (line: unknown): line is RouteMap["line"] =>
  Array.isArray(line) &&
  line.length > 1 &&
  line.every((point) => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite));

/** Keeps only the dates people can still join, soonest first, and puts the route in order. */
const tidy = (trip: Trip, now: string): Trip => ({
  ...trip,
  map: trip.map && isLine(trip.map.line) ? trip.map : null,
  elevation: trip.elevation.toSorted((a, b) => a.km - b.km),
  stops: trip.stops.toSorted((a, b) => a.km - b.km),
  departures: trip.departures.filter(({ date }) => date > now).toSorted((a, b) => a.date.localeCompare(b.date)),
});

export async function getHomepage() {
  return read<Homepage>("homepage", HOMEPAGE_PARTS, await currentStatus());
}

export async function getGuides() {
  return read<Guide[]>("guides", { sort: "name", "pagination[pageSize]": "100" }, await currentStatus());
}

export async function getTrips() {
  const [trips, now] = await Promise.all([
    read<Trip[]>("trips", { ...TRIP_PARTS, "pagination[pageSize]": "100" }, await currentStatus()),
    today(),
  ]);
  return trips.map((trip) => tidy(trip, now));
}

export async function getTrip(slug: string) {
  const [[trip], now] = await Promise.all([
    read<Trip[]>("trips", { ...TRIP_PARTS, "filters[slug][$eq]": slug }, await currentStatus()),
    today(),
  ]);
  return trip ? tidy(trip, now) : null;
}

/** For generateStaticParams, which runs at build time without a request. */
export async function getPublishedSlugs() {
  const trips = await read<Pick<Trip, "slug">[]>(
    "trips",
    { "fields[0]": "slug", "pagination[pageSize]": "100" },
    "published",
  );
  return trips.map(({ slug }) => slug);
}
