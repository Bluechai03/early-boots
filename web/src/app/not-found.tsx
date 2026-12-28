import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap page">
      <h1>We can’t find that page</h1>
      <p>The hike may have finished for the season, or the link may be wrong.</p>
      <Link href="/#hikes" className="button main">
        See the next hikes
      </Link>
    </main>
  );
}
