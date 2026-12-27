// Fills an empty Strapi with the sample hiking company, a read-only API token and the
// webhook that tells the website when content changes. Run once: npm run seed
const fs = require('node:fs');
const path = require('node:path');
const { createStrapi, compileStrapi } = require('@strapi/strapi');

const guides = [
  { name: 'Joel Mercado', slug: 'joel-mercado' },
  { name: 'Salma Rahal', slug: 'salma-rahal' },
  { name: 'Tariq Noor', slug: 'tariq-noor' },
];

const samples = path.resolve(__dirname, '../sample-content');
const photoDetails = require('../sample-content/photos.json');
const routes = require('../sample-content/routes.json');

/** The same for every sample hike. */
const usual = {
  startTime: '06:45:00.000',
  groupSize: 11,
  included: 'A guide for the whole hike\nFirst aid\nCoffee',
  notIncluded: 'Transport to the start\nWater and snacks',
  whatToBring: [
    { picture: 'Water', name: '3 litres of water', note: 'for each person' },
    { picture: 'Hat', name: 'A hat', note: 'there is little shade' },
    { picture: 'Shoes', name: 'Shoes with grip', note: 'the ground is rocky' },
    { picture: 'Snacks', name: 'Snacks', note: 'enough for the whole hike' },
  ],
};

// The places are real. The dates, groups, prices and guides are made up.
// weeks: how many weekends from now each date falls. A negative number is in the past.
const trips = [
  {
    title: 'Wadi Shawka Dam loop', level: 'Easy', emirate: 'Ras Al Khaimah', guide: 'salma-rahal', hours: 3.5, priceAed: 200,
    summary: 'A loop from the dam. You walk along the wadi, climb to the ridge and come back along the top.',
    meetingPoint: 'Shawka Dam car park',
    photo: 'dam', photos: ['pools', 'path', 'sunrise', 'peak'],
    weeks: [{ in: -1, day: 'Saturday', going: 9 }, { in: 0, day: 'Saturday', going: 5 }, { in: 2, day: 'Saturday', going: 2 }],
  },
  {
    title: 'Al Rabi hill', level: 'Easy', emirate: 'Sharjah', area: 'Khor Fakkan', guide: 'salma-rahal', hours: 2.5, priceAed: 150,
    summary: 'A short hike up a hill beside Khor Fakkan. You can see the town and the sea from the top.',
    meetingPoint: 'Al Rabi trail car park, Khor Fakkan',
    photo: 'khor', photos: ['rafisah'],
    weeks: [{ in: 0, day: 'Sunday', going: 11 }],
  },
  {
    title: 'Hidden Oasis loop', level: 'Hard', emirate: 'Ras Al Khaimah', guide: 'tariq-noor', hours: 6, priceAed: 250,
    summary: 'Our longest and highest hike. It goes past the palms in Wadi Jib and up to a high ridge.',
    meetingPoint: 'The start of the track in Wadi Jib',
    photo: 'palms', photos: ['gorge', 'terraces'],
    weeks: [{ in: 1, day: 'Saturday', going: 7 }],
  },
  {
    title: 'Hatta ridge loop', level: 'Moderate', emirate: 'Dubai', area: 'Hatta', guide: 'joel-mercado', hours: 2.5, priceAed: 150,
    summary: 'A short hike with a steep climb. It starts near the town and goes up to the ridge.',
    meetingPoint: 'Hatta Wadi Hub',
    photo: 'hatta', photos: ['valley'],
    weeks: [{ in: 1, day: 'Sunday', going: 3 }],
  },
];

/** The Saturday or Sunday of a weekend counted from the next one, as YYYY-MM-DD. */
function weekendDate({ in: weeks, day }) {
  const date = new Date();
  const daysToSaturday = (6 - date.getUTCDay() + 7) % 7 || 7;
  date.setUTCDate(date.getUTCDate() + daysToSaturday + weeks * 7 + (day === 'Sunday' ? 1 : 0));
  return date.toISOString().slice(0, 10);
}

const homepage = {
  headline: 'Hike in the UAE mountains',
  choicesTitle: 'What kind of hike do you want?',
  choices: [
    { picture: 'Dam', label: 'My first hike', trip: 'wadi-shawka-dam-loop', reason: 'It’s easy, and the group walks at the pace of the slowest person.' },
    { picture: 'Mountain', label: 'A hard climb', trip: 'hidden-oasis-loop', reason: 'Our longest and highest hike. The steepest kilometre goes up 200 metres.' },
    { picture: 'Palms', label: 'Palms and views', trip: 'hidden-oasis-loop', reason: 'You walk past the palms in Wadi Jib and up to a high ridge.' },
    { picture: 'Boots', label: 'I’m going alone', trip: 'hatta-ridge-loop', reason: 'It’s a short morning, so it’s easy to join on your own.' },
    { picture: 'Lake', label: 'A quiet walk', trip: 'wadi-shawka-dam-loop', reason: 'You walk along the wadi, between the hills.' },
  ],
  sections: [
    { __component: 'section.hikes', title: 'Next hikes' },
    { __component: 'section.climbs', title: 'Compare the climbs' },
    { __component: 'section.guides', title: 'Guides' },
  ],
  seo: { title: 'Early Boots: small guided hikes in the UAE', description: 'Small guided hikes in the Hajar Mountains. See each route on a 3D map, with its dates, level and price.' },
};

const slugify = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** Adds a picture to Strapi's media library and returns its id. */
async function upload(strapi, file, alternativeText) {
  const filepath = path.join(samples, file);
  const [{ id }] = await strapi.plugin('upload').service('upload').upload({
    data: { fileInfo: { name: path.basename(file), alternativeText } },
    files: { filepath, originalFilename: path.basename(file), mimetype: 'image/jpeg', size: fs.statSync(filepath).size },
  });
  return id;
}

async function seed(strapi) {
  if ((await strapi.documents('api::guide.guide').count({})) > 0) {
    throw new Error('This Strapi already has guides, so nothing was added.');
  }

  const guideIds = {};
  for (const data of guides) {
    const doc = await strapi.documents('api::guide.guide').create({ data, status: 'published' });
    guideIds[data.slug] = doc.documentId;
  }

  const images = {};
  for (const [name, { alt }] of Object.entries(photoDetails)) {
    images[name] = await upload(strapi, `photos/${name}.jpg`, alt);
  }
  const photo = (name) => {
    const { caption, credit, creditUrl } = photoDetails[name];
    return { image: images[name], caption, credit, creditUrl };
  };

  const tripIds = {};
  for (const { guide, weeks, ...trip } of trips) {
    const slug = slugify(trip.title);
    const doc = await strapi.documents('api::trip.trip').create({
      data: {
        ...usual,
        ...trip,
        slug,
        guide: guideIds[guide],
        photo: photo(trip.photo),
        photos: trip.photos.map(photo),
        departures: weeks.map(({ going, ...when }) => ({ date: weekendDate(when), going })),
        elevation: routes[slug].map(([km, metres]) => ({ km, metres })),
        map: { terrain: require(`../sample-content/terrain/${slug}.json`) },
      },
      status: 'published',
    });
    tripIds[slug] = doc.documentId;
  }
  await strapi.documents('api::homepage.homepage').create({
    data: { ...homepage, choices: homepage.choices.map((choice) => ({ ...choice, trip: tripIds[choice.trip] })) },
    status: 'published',
  });

  const token = await strapi.service('admin::api-token').create({
    name: 'Website (read only)',
    description: 'Used by the Next.js site to read content',
    type: 'read-only',
    lifespan: null,
  });

  await strapi.get('webhookStore').createWebhook({
    name: 'Refresh the website',
    url: `${process.env.CLIENT_URL}/api/revalidate`,
    headers: { Authorization: `Bearer ${process.env.REVALIDATE_SECRET}` },
    events: ['entry.publish', 'entry.unpublish', 'entry.delete', 'media.update', 'media.delete'],
    isEnabled: true,
  });

  // The browser checks set WEB_ENV_FILE, so they never touch your own web/.env.local.
  const envFile = process.env.WEB_ENV_FILE ?? path.resolve(__dirname, '../../web/.env.local');
  fs.appendFileSync(envFile, `STRAPI_API_TOKEN=${token.accessKey}\n`);
}

async function main() {
  const strapi = await createStrapi(await compileStrapi()).load();
  try {
    await seed(strapi);
    console.log('Sample content added. The website now has its read-only token.');
  } finally {
    await strapi.destroy();
  }
}

main().then(() => process.exit(0)).catch((error) => {
  console.error(error.message);
  process.exit(1);
});
