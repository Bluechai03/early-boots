"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** The links in the top bar. A hike page leads back to all the hikes first. */
export function SiteLinks({ hikes, guides }: { hikes: boolean; guides: boolean }) {
  const onHike = usePathname().startsWith("/hikes/");
  return (
    <nav aria-label="Main" data-back={onHike}>
      {onHike ? <Link href="/">All hikes</Link> : hikes && <Link href="/#hikes">Hikes</Link>}
      {guides && <Link href="/#guides">Guides</Link>}
    </nav>
  );
}
