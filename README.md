# Early Boots

[Open the demo](https://early-boots.vercel.app) and explore four hikes in the UAE. Pick a hike, then move the group along its height chart to see where the steep climbs are and how the light changes along the route.

Early Boots is a fictional hiking company. The guides, groups, dates and prices are made up. The places, routes, terrain and landscape photos are real.

I decide what to build and what to leave out, and I test it. Claude Code writes much of the code.

![The homepage with four hikes shown as 3D block maps](docs/screenshots/homepage.jpg)

## Try it

- Choose the kind of hike you want, or compare the climbs, upcoming dates, prices and places left. Sample dates move forward to the coming weekends in UAE time.
- Open a hike to see its dates, guides, photos and packing list. Hidden Oasis has two guides, with the lead guide listed first. Change the group size to see the total price.
- Rotate or zoom the map. Play the walk or jump to the highest point. Switch between natural colours, height and steepness.
- Return in the same browser to see your saved hiker, packing list, map colours and choice of hike type.

![A hike with the group on the map and the height chart below it](docs/screenshots/hike-page.jpg)

## Run locally

Use Node.js 24 and npm. Keep the whole repository together. The Next.js app reads the sample content directly from `cms/sample-content`. You only need to install the website dependencies. No CMS, database, account, API token or environment file is required.

```sh
git clone https://github.com/Bluechai03/early-boots.git
cd early-boots/web
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) or the address printed by Next.js. Dismiss the demo notice and open a hike. You should see a date, a price and a height chart. The first run and production build need internet access to download the fonts.

## Check the website

Stop the development server with Ctrl+C. From `web`, run the unit tests, lint and type checks, then build and start the production site.

```sh
npm test
npm run lint
npx next typegen
npx tsc --noEmit
npm run build
npm start
```

Leave the site running. In a second terminal at the repository root, install the browser checks and Chromium.

```sh
cd e2e
npm ci
npx playwright install chromium
npm run typecheck
```

Run the sample content checks against the running site. In PowerShell, use these commands.

```powershell
$env:CLIENT_URL = "http://localhost:3000"
npx playwright test --project="sample content"
```

In Bash or zsh, use this command.

```sh
CLIENT_URL=http://localhost:3000 npx playwright test --project="sample content"
```

These checks cover upcoming hikes, a hike photo, credits and disabled preview and refresh endpoints. On every pull request, `npm test` in `e2e` runs the web unit tests first, then starts the full browser suite. That suite also needs Strapi and its dependencies for the editor tests.

## How it works

- [Sample content](cms/sample-content) holds the hikes, guides, homepage sections, photos and terrain. [The sample reader](web/src/lib/sample.ts) prepares them for the pages when `STRAPI_URL` is unset. Leave it unset to match the public demo.
- [Homepage sections](web/src/components/sections.tsx) show hikes, climb comparisons, guides, common questions and text.
- [The map](web/src/map) uses WebGL. `scene.ts` chooses what to show, `renderer.ts` draws it and `sun.ts` works out the light.

To deploy the demo on Vercel, import the whole repository and select `web` as the root directory. Include files outside that directory so the build can read the sample content.

## Known limits

- Booking is simulated. The Book button confirms that nothing was booked.
- The demo uses bundled content. There is no live editor, draft preview or publishing service.
- Walking times and sunlight are approximate. Do not use the maps for navigation.
- Without WebGL, the hike list, text and height charts still work, but the 3D maps are unavailable.
- A missing hike shows a page with a link back to the hikes. Because the response has already started streaming, it can return HTTP 200. Next.js marks the page to keep it out of search results.

## Credits

Photo credits are in `cms/sample-content/photos.json` and on the website's credits page. They are all CC BY-SA 4.0 from Wikimedia Commons, resized.

Map data is © OpenStreetMap contributors. Heights are from Copernicus GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.
