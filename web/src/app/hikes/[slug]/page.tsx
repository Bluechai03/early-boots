import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { HikeCards } from "@/components/hike-card";
import { HikeStage } from "@/components/hike-stage";
import { HikerMaker } from "@/components/hiker-maker";
import { PackingList } from "@/components/packing-list";
import { PhotoGallery } from "@/components/photo-gallery";
import others from "@/components/sections.module.css";
import { shortDate } from "@/lib/format";
import { getGuides, getPublishedSlugs, getTrip, getTrips } from "@/lib/strapi";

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
      {/* For the moment before a hike that isn't saved yet arrives. */}
      <Suspense fallback={<p className="wrap page">Loading the hike…</p>}>
        <Hike params={params} />
      </Suspense>
    </main>
  );
}

async function Hike({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [trip, allTrips, guides] = await Promise.all([getTrip(slug), getTrips(), getGuides()]);
  if (!trip) notFound();

  const otherTrips = allTrips.filter((other) => other.slug !== slug && other.departures.length > 0);
  const photos = trip.photo ? [trip.photo, ...trip.photos] : trip.photos;

  // For a hike that is full: the soonest other hike with places left.
  const [free] = otherTrips
    .flatMap(({ slug, title, departures }) => departures.filter(({ left }) => left > 0).map(({ date }) => ({ slug, title, date })))
    .toSorted((a, b) => a.date.localeCompare(b.date));
  const another = free ? { slug: free.slug, label: `${free.title}, ${shortDate(free.date)}` } : null;

  return (
    <>
      <HikeStage
        key={slug}
        trip={trip}
        guideIndexes={trip.guides.map((guide) => guides.findIndex(({ documentId }) => documentId === guide.documentId))}
        another={another}
      />
      {photos.length > 0 && <PhotoGallery photos={photos} />}
      {trip.whatToBring.length > 0 && <PackingList items={trip.whatToBring} />}
      <HikerMaker />
      {otherTrips.length > 0 && (
        <section className={others.hikes}>
          <div className="wrap">
            <h2>Other hikes</h2>
            <HikeCards trips={otherTrips.slice(0, 3)} />
          </div>
        </section>
      )}
    </>
  );
}
