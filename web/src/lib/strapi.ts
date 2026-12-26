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

export type Trip = {
  documentId: string;
  title: string;
  slug: string;
  level: "Easy" | "Moderate" | "Hard";
  emirate: string;
  summary: string;
  description: string;
  startTime: string;
  hours: number;
  priceAed: number;
  meetingPoint: string;
  whatToBring: string;
  guide: Guide | null;
  departures: { id: number; date: string; isFull: boolean }[];
  elevation: ElevationPoint[];
};

export type Homepage = {
  announcement: string | null;
  headline: string;
  intro: string;
  firstHikeTitle: string;
  firstHikeText: string;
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

const TRIP_PARTS = { "populate[0]": "guide", "populate[1]": "departures", "populate[2]": "elevation" };

/** Keeps only the dates people can still join, soonest first. */
const withUpcomingDates = (trip: Trip, now: string): Trip => ({
  ...trip,
  departures: trip.departures.filter(({ date }) => date > now).toSorted((a, b) => a.date.localeCompare(b.date)),
});

export async function getHomepage() {
  return read<Homepage>("homepage", { populate: "seo" }, await currentStatus());
}

export async function getGuides() {
  return read<Guide[]>("guides", { sort: "name", "pagination[pageSize]": "100" }, await currentStatus());
}

export async function getTrips() {
  const [trips, now] = await Promise.all([
    read<Trip[]>("trips", { ...TRIP_PARTS, "pagination[pageSize]": "100" }, await currentStatus()),
    today(),
  ]);
  return trips.map((trip) => withUpcomingDates(trip, now));
}

export async function getTrip(slug: string) {
  const [[trip], now] = await Promise.all([
    read<Trip[]>("trips", { ...TRIP_PARTS, "filters[slug][$eq]": slug }, await currentStatus()),
    today(),
  ]);
  return trip ? withUpcomingDates(trip, now) : null;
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
