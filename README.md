# Early Boots

A demo website for a made-up hiking company, built with Next.js and Strapi. The team can change the trips, dates, guides and homepage in Strapi without a developer. The company and its routes are not real.

## What it shows

- **Content that links together.** Each trip has a guide and a list of dates, so every detail is edited in one place.
- **Dates that look after themselves.** A hike leaves the website on the day it happens. Nobody has to delete it.
- **Routes drawn from content.** Editors enter a few heights along the route, and the site draws the profile and works out the distance and climb.
- **Preview before publishing.** "Open preview" in Strapi shows unpublished changes on the real page.
- **Fast pages that stay current.** Pages are cached, and publishing in Strapi refreshes them.
- **Limited access.** The website reads Strapi with a read-only token that stays on the server.

## Run it

You need Node 22 or newer.

1. In `cms`, run `npm install`, then copy `.env.example` to `.env`. Replace every "to be modified" value with your own random text.
2. In `web`, run `npm install`, then copy `.env.example` to `.env.local`. Use the same `PREVIEW_SECRET` and `REVALIDATE_SECRET` as in `cms/.env`, and delete the empty `STRAPI_API_TOKEN` line.
3. In `cms`, run `npm run seed`. It adds sample trips on the coming weekends and writes the read-only token to `web/.env.local`.
4. In `cms`, run `npm run develop` and create your admin account at http://localhost:1337/admin.
5. In `web`, run `npm run dev` and open http://localhost:3000.

Start Strapi before you run `npm run build` in `web`, because the build reads the content.

## Check it

In `e2e`, run `npm install` and `npx playwright install chromium` once, then `npm test`. This starts a separate Strapi and website with their own sample content, then opens them in a real browser. Your own content isn't touched. The same checks run on every pull request.

## Where things are

- `cms/src/api`: the three kinds of content (trip, guide and homepage)
- `cms/config/admin.ts`: which page each preview opens
- `web/src/lib/strapi.ts`: every read from Strapi
- `e2e/tests`: the browser checks
- `web/src/app/api`: the preview and refresh addresses that Strapi calls

## Known limits

- It isn't online yet, and you can't book a hike.
- An address for a hike that doesn't exist shows the "can't find that page" message but answers with status 200, because the page has started streaming. Next.js marks it as not to be indexed.
- Guide photos can be added in Strapi but aren't shown on the site yet.
