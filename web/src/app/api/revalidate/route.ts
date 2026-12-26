import { revalidateTag } from "next/cache";
import { CONTENT_TAG } from "@/lib/strapi";
import { secretMatches } from "@/lib/secret";

/** Strapi calls this webhook when something is published, unpublished or deleted. */
export async function POST(request: Request) {
  const given = request.headers.get("authorization")?.replace("Bearer ", "") ?? null;
  if (!secretMatches(given, process.env.REVALIDATE_SECRET)) {
    return new Response("Not allowed", { status: 401 });
  }
  // Expire at once, so an editor who publishes and reloads sees the change.
  revalidateTag(CONTENT_TAG, { expire: 0 });
  return Response.json({ refreshed: true });
}
