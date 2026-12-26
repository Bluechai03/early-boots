// Fills an empty Strapi with the sample hiking company, a read-only API token and the
// webhook that tells the website when content changes. Run once: npm run seed
const fs = require('node:fs');
const path = require('node:path');
const { createStrapi, compileStrapi } = require('@strapi/strapi');

const guides = [
  { name: 'Salma Rahal', slug: 'salma-rahal', bio: 'Salma leads our easy hikes. She knows the local plants and walks at the back of the group.' },
  { name: 'Joel Mercado', slug: 'joel-mercado', bio: 'Joel leads our moderate hikes. He carries extra water for the group.' },
  { name: 'Tariq Noor', slug: 'tariq-noor', bio: 'Tariq leads our hard hikes. Ask him if you’re not sure a hike is right for you.' },
];

const samples = path.resolve(__dirname, '../sample-content');
const photoDetails = require('../sample-content/photos.json');
const routes = require('../sample-content/routes.json');

const bring = {
  water: { picture: 'Water', name: '3 litres of water', note: 'For each person' },
  hat: { picture: 'Hat', name: 'A hat', note: 'There is little shade' },
  shoes: { picture: 'Shoes', name: 'Shoes with grip', note: 'The ground is rocky' },
  snacks: { picture: 'Snacks', name: 'Snacks', note: 'Enough for the whole hike' },
  torch: { picture: 'Torch', name: 'A head torch', note: 'In case we finish late' },
};
const usualThings = [bring.water, bring.hat, bring.shoes, bring.snacks];
const stops = (...rows) => rows.map(([km, title, text]) => ({ km, title, text }));

// The places are real. The dates, prices and guides are made up.
// weeks: how many weekends from now each date falls. A negative number is in the past.
const trips = [
  {
    title: 'Wadi Shawka Dam loop', level: 'Easy', emirate: 'Ras Al Khaimah', guide: 'salma-rahal', startTime: '06:00:00.000', hours: 3.5, priceAed: 150,
    summary: 'A flat walk along the wadi, one short climb, and a walk back along the ridge above the reservoir.',
    description: 'The first three kilometres are flat. The climb is short but steep, with some loose rock.',
    meetingPoint: 'Shawka Dam car park',
    whatToBring: usualThings,
    photo: 'dam', photos: ['pools', 'path', 'peak'],
    weeks: [{ in: -1, day: 'Saturday' }, { in: 0, day: 'Saturday' }, { in: 2, day: 'Saturday', isFull: true }, { in: 4, day: 'Sunday' }],
    stops: stops(
      [0, 'The dam', 'Flat ground past the reservoir.'],
      [1.6, 'Along the wadi', 'Flat walking between the hills.'],
      [3.5, 'The climb', 'About 130 metres up.'],
      [4.23, 'Highest point', '474 metres. We stop for coffee.'],
      [5.7, 'Along the ridge', 'Small ups and downs on the way back.'],
      [7.5, 'Down to the dam', 'A short, steep end.'],
    ),
  },
  {
    title: 'Al Rabi hill', level: 'Easy', emirate: 'Sharjah', area: 'Khor Fakkan', guide: 'salma-rahal', startTime: '06:30:00.000', hours: 2.5, priceAed: 120,
    summary: 'A short, steep hike from the edge of Khor Fakkan to the top of the hill, with views over the town.',
    description: 'The path is steep for most of the way up. There is little shade, so we start early.',
    meetingPoint: 'Al Rabi trail car park, Khor Fakkan',
    whatToBring: usualThings,
    photo: 'khor', photos: ['village', 'rafisah'],
    weeks: [{ in: 0, day: 'Sunday', isFull: true }],
    stops: stops(
      [0, 'The start', 'At the foot of the hill, on the edge of town.'],
      [0.6, 'The climb', 'Steep from here to the top.'],
      [1.62, 'Highest point', '389 metres. We stop for coffee.'],
      [2.5, 'The second path', 'We go down a different path, with zigzags.'],
      [3.7, 'Nearly back', 'The last part is the same path we started on.'],
    ),
  },
  {
    title: 'Hidden Oasis loop', level: 'Hard', emirate: 'Ras Al Khaimah', area: 'Below Jebel Jais', guide: 'tariq-noor', startTime: '06:00:00.000', hours: 6, priceAed: 260,
    summary: 'A full-day hike up Wadi Jib to a group of palm trees, then a long climb to the farming village of Musaibat.',
    description: 'This is our longest hike, with the most climbing. Choose it if you hike often and are comfortable on steep, rocky ground.',
    meetingPoint: 'The start of the track in Wadi Jib',
    whatToBring: [bring.water, bring.hat, bring.shoes, bring.torch],
    photo: 'palms', photos: ['gorge', 'terraces', 'jais'],
    weeks: [{ in: 1, day: 'Saturday' }, { in: 3, day: 'Saturday' }],
    stops: stops(
      [0, 'Wadi Jib', 'A wide track up the valley.'],
      [3.9, 'The oasis', 'Palms and flat green ground.'],
      [4.4, 'The long climb', 'Uphill most of the way to the top.'],
      [6.2, 'Highest point', '1,019 metres. We stop for lunch.'],
      [6.6, 'Musaibat', 'Old stone fields next to the path.'],
      [8.8, 'Down to Wadi Lahsa', 'Steep and rocky.'],
    ),
  },
  {
    title: 'Hatta ridge loop', level: 'Moderate', emirate: 'Dubai', area: 'Hatta', guide: 'joel-mercado', startTime: '06:30:00.000', hours: 2.5, priceAed: 180,
    summary: 'A flat walk up the valley, then a steep climb to the ridge above Hatta.',
    description: 'The first part is almost flat. The climb is about 200 metres, and the way down is just as steep.',
    meetingPoint: 'Hatta Wadi Hub',
    whatToBring: usualThings,
    photo: 'hatta', photos: ['valley', 'ridge', 'reeds'],
    weeks: [{ in: 1, day: 'Sunday' }, { in: 4, day: 'Saturday' }],
    stops: stops(
      [0, 'The start', 'Next to Hatta Wadi Hub.'],
      [0.8, 'Up the valley', 'Almost flat.'],
      [1.7, 'The climb', 'About 200 metres up to the ridge.'],
      [2.45, 'Highest point', '585 metres. We stop for coffee.'],
      [3, 'The other side', 'We go down a second path. It is also steep.'],
      [4, 'Back in the valley', 'Flat walking back to the cars.'],
    ),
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
  announcement: 'We add new dates every month',
  headline: 'Small guided hikes in the UAE mountains',
  intro: 'We hike in the Hajar Mountains on weekend mornings, from October to March. A guide leads every group and brings first aid and coffee.',
  photos: ['pools', 'path', 'people', 'peak'],
  facts: [
    { value: '4 routes', label: 'from easy to hard' },
    { value: 'Under 12', label: 'people in a group' },
    { value: '6 am', label: 'is a normal start' },
    { value: 'Oct to Mar', label: 'is our season' },
  ],
  sections: [
    { __component: 'section.hikes', title: 'Next hikes' },
    { __component: 'section.dates', title: 'All dates', climbsTitle: 'Compare the climbs' },
    { __component: 'section.photos', photos: ['village', 'rafisah', 'gorge', 'terraces', 'jais', 'valley'] },
    {
      __component: 'section.morning',
      title: 'One morning, hour by hour',
      text: 'This is the Wadi Shawka Dam loop. The times are close, not exact.',
      trip: 'wadi-shawka-dam-loop',
    },
    {
      __component: 'section.questions',
      title: 'Your first hike',
      text: 'Choose an easy hike first, even if you’re fit, because the ground is rocky. The group walks at the pace of the slowest person.',
      questions: [
        { question: 'I have never hiked. Can I come?', answer: 'Yes. Choose an easy hike. The guide stays with the group the whole way.' },
        { question: 'How do I get to the start?', answer: 'You drive to the meeting point. It is on the page of every hike.' },
        { question: 'Is there water on the way?', answer: 'No. Bring 3 litres for each person.' },
        { question: 'What happens if it rains?', answer: 'We cancel the hike if heavy rain is expected, because a wadi can flood.' },
        { question: 'How big is the group?', answer: 'Fewer than 12 people.' },
      ],
      bringTitle: 'What to bring',
      bring: usualThings,
    },
    { __component: 'section.guides', title: 'Your guides', photo: 'people' },
  ],
  seo: { title: 'Early Boots: small guided hikes in the UAE', description: 'Small guided hikes in the Hajar Mountains for beginners and regular hikers. See the next dates, the level of each route and who is guiding.' },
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
    const { elevation, line } = routes[slug];
    const doc = await strapi.documents('api::trip.trip').create({
      data: {
        ...trip,
        slug,
        guide: guideIds[guide],
        photo: photo(trip.photo),
        photos: trip.photos.map(photo),
        departures: weeks.map(({ isFull = false, ...when }) => ({ date: weekendDate(when), isFull })),
        elevation: elevation.map(([km, metres]) => ({ km, metres })),
        map: { image: await upload(strapi, `maps/${slug}.jpg`, `Terrain map of ${trip.title}`), line },
      },
      status: 'published',
    });
    tripIds[slug] = doc.documentId;
  }
  const sections = homepage.sections.map((section) => ({
    ...section,
    ...(section.photos && { photos: section.photos.map(photo) }),
    ...(section.photo && { photo: photo(section.photo) }),
    ...(section.trip && { trip: tripIds[section.trip] }),
  }));
  await strapi.documents('api::homepage.homepage').create({
    data: { ...homepage, photos: homepage.photos.map(photo), sections },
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
