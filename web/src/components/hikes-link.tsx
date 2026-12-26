"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Goes to the list of hikes. From a hike page it goes to that hike's card, so people keep their place. */
export function HikesLink() {
  const slug = usePathname().match(/^\/hikes\/([^/]+)/)?.[1];
  return <Link href={`/#${slug ?? "hikes"}`}>Hikes</Link>;
}
