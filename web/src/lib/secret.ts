import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** False when the expected secret is missing, so a forgotten setting never opens the door. */
export function secretMatches(given: string | null, expected: string | undefined) {
  return Boolean(given && expected) && timingSafeEqual(digest(given!), digest(expected!));
}
