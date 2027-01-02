import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTrip } from "@/lib/strapi";
import { hasStory, storyHike } from "@/story/hikes.mts";

export const metadata = { title: "Lead the walk", robots: { index: false } };

export function generateStaticParams() {
  return [{ slug: storyHike }];
}

type Props = PageProps<"/hikes/[slug]/story">;

export default function StoryPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="wrap page">Loading the walk...</p>}>
      <Story params={params} />
    </Suspense>
  );
}

async function Story({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  if (!hasStory(slug)) notFound();
  const trip = await getTrip(slug);
  if (!trip) notFound();

  return (
    <main className="wrap page">
      <h1>Lead the walk</h1>
      <p>You’re the guide on the {trip.title}. The people and events are made up.</p>
      <Link href={`/hikes/${slug}`} className="button main">Back to the hike</Link>
    </main>
  );
}
