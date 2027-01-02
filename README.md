# Early Boots

A demo website for a made-up hiking company, built with Next.js and Strapi. The team can change the trips, dates, guides and homepage in Strapi without a developer. The company, its guides, dates and prices are made up. The routes and photos are of real places in the UAE.

Open the demo: https://early-boots.vercel.app

I decide what to build and what to leave out, and I test it. Claude Code writes much of the code.

![The homepage, with four hikes as 3D block maps](docs/screenshots/homepage.jpg)

![A hike page, with the group on the map and the height chart below it](docs/screenshots/hike-page.jpg)

![The same hike in Strapi, where an editor changes its price, places and meeting point](docs/screenshots/strapi.jpg)

## What it shows

- **Content that links together.** Each trip has its guides, in order, and a list of dates, so every detail is edited in one place.
- **Dates that look after themselves.** A hike leaves the website on the day it happens. Nobody has to delete it.
- **Hikes as 3D maps.** Each hike is a small block map made from real heights. Visitors turn it, zoom in and move a group along the route, with the time, the height and the sunlight for that place. It uses WebGL without a library, and draws only when something changes. Without 3D, the height chart and the words still work.
- **Routes drawn from content.** A hike without a 3D map gets its height chart from the heights an editor types in.
- **Groups and places.** Editors enter how many people are going. The website works out the places left and the price, and marks full dates.
- **A homepage built from sections.** Editors choose the kinds of hike that visitors can pick, and add, remove and reorder the parts below the maps: hikes, climbs, guides, common questions and text. The links at the top follow the sections that are there.
- **An editor in plain words.** Every field in Strapi has a clear name, and the ones that are easy to get wrong have a hint. A closed row shows its date, distance or question.
- **Preview before publishing.** "Open preview" in Strapi shows unpublished changes on the real page.
- **Fast pages that stay current.** Pages are cached, and publishing in Strapi refreshes them.
- **Limited access.** The website reads Strapi with a read-only token that stays on the server.

What visitors choose (their hiker, packed things, map colours and kind of hike) stays in their own browser.

## Run it

You need Node 22 or newer.

1. In `cms`, run `npm install`, then copy `.env.example` to `.env`. Replace every "to be modified" value with your own random text.
2. In `web`, run `npm install`, then copy `.env.example` to `.env.local`. Use the same `PREVIEW_SECRET` and `REVALIDATE_SECRET` as in `cms/.env`, and delete the empty `STRAPI_API_TOKEN` line.
3. In `cms`, run `npm run seed`. It adds sample trips on the coming weekends and writes the read-only token to `web/.env.local`.
4. In `cms`, run `npm run develop` and create your admin account at http://localhost:1337/admin.
5. In `web`, run `npm run dev` and open http://localhost:3000.

If you ran an older version, delete `cms/.tmp/data.db` and start again from step 3. This removes your local content and your local admin account.

Start Strapi before you run `npm run build` in `web`, because the build reads the content.

## Put it online

The public demo is only the website, without Strapi. When there is no `STRAPI_URL`, it shows the sample content from `cms/sample-content`, with dates on the coming weekends. On Vercel, import the repo and choose `web` as the root directory. It needs no settings or database.

To put your own content online, host Strapi too and give the website the four values from `web/.env.example`.

## Check it

Run `npm test` in `web` for the unit tests alone. The browser test command below runs them first on every pull request.

In `e2e`, run `npm install` and `npx playwright install chromium` once, then `npm test`. This starts a separate Strapi and website with their own sample content, then opens them in a real browser. Your own content isn't touched. The same checks run on every pull request.

## Where things are

- `cms/src/api`: the three kinds of content (trip, guide and homepage)
- `cms/src/editor-settings.ts`: the names and hints editors see. They are applied each time Strapi starts, so change them here and not in Strapi's own settings
- `cms/config/admin.ts`: which page each preview opens
- `cms/src/components/section`: the homepage sections. `web/src/components/sections.tsx` shows them
- `web/src/lib/strapi.ts`: every read from Strapi
- `web/src/map`: the 3D maps. `scene.ts` decides what is shown, `renderer.ts` draws it, and `sun.ts` works out the light
- `web/src/app/globals.css`: the colours and sizes. The fonts are set in `web/src/lib/fonts.ts`
- `cms/sample-content`: the sample hikes, photos, 3D maps and routes. `cms/scripts/seed.js` puts them in Strapi, and `web/src/lib/sample.ts` shows them without it
- `e2e/tests`: the browser checks
- `web/src/app/api`: the preview and refresh addresses that Strapi calls

## Known limits

- The public demo has no Strapi behind it, so editing only works when you run the project yourself.
- You can't book a hike. The Book button says that nothing was booked. A real site would ask for a name and phone number there.
- The heights and route of a 3D map are a JSON file made outside Strapi. `cms/sample-content/terrain` has four examples. A hike without one still works.
- Walking times and sunlight are close, not exact. The maps are for the demo, so don't use them to find your way on a hike.
- An address for a hike that doesn't exist shows the "can't find that page" message but answers with status 200, because the page has started streaming. Next.js marks it as not to be indexed.
- Guide photos can be added in Strapi but aren't shown on the site yet.

## Credits

Photo credits are in `cms/sample-content/photos.json` and on the website's credits page. They are all CC BY-SA 4.0 from Wikimedia Commons, resized.

Map data is © OpenStreetMap contributors. Heights are from Copernicus GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.
