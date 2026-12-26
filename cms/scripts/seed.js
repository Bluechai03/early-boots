// Fills an empty Strapi with the sample hiking company, a read-only API token and the
// webhook that tells the website when content changes. Run once: npm run seed
const fs = require('node:fs');
const path = require('node:path');
const { createStrapi, compileStrapi } = require('@strapi/strapi');

const guides = [
  { name: 'Salma Rahal', slug: 'salma-rahal', bio: 'Salma leads our easy hikes. She stops often, points out the plants and never leaves anyone at the back.' },
  { name: 'Joel Mercado', slug: 'joel-mercado', bio: 'Joel likes long ridges and early starts. He carries the extra water, so you can ask him for some.' },
  { name: 'Tariq Noor', slug: 'tariq-noor', bio: 'Tariq guides the steep routes. He will tell you honestly if a hike is too much for you yet.' },
];

const profile = (...points) => points.map(([km, metres]) => ({ km, metres }));

// weeks: how many weekends from now each date falls. A negative number is in the past.
const trips = [
  {
    title: 'Date palm wadi', level: 'Easy', emirate: 'Fujairah', guide: 'salma-rahal', startTime: '07:30:00.000', hours: 2.5, priceAed: 150,
    summary: 'A flat walk between old farms and shallow pools.',
    description: 'This is the one to pick if you have never hiked here. The path follows the bottom of the valley, so there is shade early on and almost no climbing.\n\nWe stop at the pools for coffee before we walk back.',
    meetingPoint: 'The car park at the start of the valley. Any car can reach it.',
    whatToBring: '1.5 litres of water, a hat and shoes with grip',
    weeks: [{ in: 0, day: 'Sunday', isFull: true }, { in: 2, day: 'Sunday' }, { in: 4, day: 'Sunday' }],
    elevation: profile([0, 180], [0.8, 195], [1.6, 214], [2.3, 240], [2.9, 262], [3.6, 236], [4.4, 205], [5.2, 180]),
  },
  {
    title: 'Goat saddle loop', level: 'Moderate', emirate: 'Ras Al Khaimah', guide: 'joel-mercado', startTime: '06:30:00.000', hours: 4, priceAed: 200,
    summary: 'Up an old goat track to a saddle with the sea on one side.',
    description: 'The climb is steady and takes about ninety minutes. At the saddle you can see the sea behind you and the mountains in front.\n\nWe go down the other side, so you never walk the same path twice.',
    meetingPoint: 'The petrol station before the mountain road. We share cars from there.',
    whatToBring: '2.5 litres of water, snacks, a hat and hiking shoes',
    weeks: [{ in: -1, day: 'Saturday' }, { in: 0, day: 'Saturday' }, { in: 3, day: 'Saturday' }],
    elevation: profile([0, 210], [0.9, 290], [1.7, 430], [2.4, 520], [3.1, 690], [3.5, 742], [4.3, 610], [5.2, 560], [6.1, 380], [7.4, 210]),
  },
  {
    title: 'Two pools canyon', level: 'Moderate', emirate: 'Sharjah', guide: 'salma-rahal', startTime: '07:00:00.000', hours: 3.5, priceAed: 180,
    summary: 'Boulder steps, narrow walls and somewhere to cool your feet.',
    description: 'You will use your hands in a few places, but nothing is high. The canyon gets narrow in the middle and opens again at the second pool.\n\nWe check the forecast the night before. If there is any chance of rain we move the date.',
    meetingPoint: 'The village mosque car park',
    whatToBring: '2 litres of water, shoes that can get wet and a dry pair of socks',
    weeks: [{ in: 1, day: 'Saturday' }, { in: 4, day: 'Saturday' }],
    elevation: profile([0, 320], [0.7, 345], [1.3, 420], [1.9, 440], [2.6, 545], [3.2, 560], [3.9, 455], [4.8, 380], [6, 320]),
  },
  {
    title: 'The long ridge', level: 'Hard', emirate: 'Ras Al Khaimah', guide: 'tariq-noor', startTime: '05:00:00.000', hours: 8, priceAed: 320,
    summary: 'A full day above a thousand metres, starting in the dark.',
    description: 'We start with head torches and reach the ridge for sunrise. After that it is up and down for four hours, with loose rock in places.\n\nPlease do one of our moderate hikes first, so Tariq knows how you walk.',
    meetingPoint: 'The trailhead lay-by. You need a car with high clearance.',
    whatToBring: '4 litres of water, lunch, a head torch, hiking boots and a warm layer',
    weeks: [{ in: 2, day: 'Saturday' }, { in: 5, day: 'Saturday' }],
    elevation: profile([0, 540], [1.4, 760], [2.6, 1010], [3.5, 1180], [4.6, 1120], [5.7, 1290], [6.9, 1210], [8.2, 1385], [9.6, 1160], [11.3, 890], [13.8, 540]),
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
  announcement: 'We hike from October to the end of March',
  headline: 'Be on the mountain before the heat is',
  intro: 'Early Boots runs small guided hikes in the Hajar Mountains. You drive to the start, and we take care of the route, the first aid kit and the coffee.',
  firstHikeTitle: 'If it’s your first hike',
  firstHikeText: 'Start with an easy one, even if you’re fit, because loose rock takes some getting used to. Bring more water than you think you need. Groups stay under twelve people, and we walk at the pace of the slowest person.',
  seo: { title: 'Early Boots: small guided hikes in the UAE', description: 'Small guided hikes in the Hajar Mountains for beginners and regular hikers. See the next dates, the level of each route and who is guiding.' },
};

const slugify = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

async function seed(strapi) {
  if ((await strapi.documents('api::guide.guide').count({})) > 0) {
    throw new Error('This Strapi already has guides, so nothing was added.');
  }

  const guideIds = {};
  for (const data of guides) {
    const doc = await strapi.documents('api::guide.guide').create({ data, status: 'published' });
    guideIds[data.slug] = doc.documentId;
  }
  for (const { guide, weeks, ...data } of trips) {
    const departures = weeks.map(({ isFull = false, ...when }) => ({ date: weekendDate(when), isFull }));
    await strapi.documents('api::trip.trip').create({
      data: { ...data, slug: slugify(data.title), guide: guideIds[guide], departures },
      status: 'published',
    });
  }
  await strapi.documents('api::homepage.homepage').create({ data: homepage, status: 'published' });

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
