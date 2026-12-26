import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { secretMatches } from "@/lib/secret";

const PREVIEWABLE = /^\/(hikes\/[a-z0-9-]+)?$/;

/** The "Open preview" button in Strapi lands here. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  if (!secretMatches(searchParams.get("secret"), process.env.PREVIEW_SECRET)) {
    return new Response("Not allowed", { status: 401 });
  }
  const path = searchParams.get("path") ?? "/";
  if (!PREVIEWABLE.test(path)) {
    return new Response("Unknown page", { status: 400 });
  }

  const draft = await draftMode();
  if (searchParams.get("status") === "published") draft.disable();
  else draft.enable();
  redirect(path);
}
