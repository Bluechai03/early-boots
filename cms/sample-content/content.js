// The sample hiking company. scripts/seed.js puts it into Strapi, and the website shows it when it has no Strapi.
// drawing: describes the picture in guides/<slug>.png, for people who can't see it. Each .png was made from the .svg
// beside it. The people are made up, so these are drawings, not photos. One guide has none.
const guides = [
  { name: 'Joel Mercado', slug: 'joel-mercado', drawing: 'A drawing of Joel, smiling, in a yellow hat and a green shirt' },
  { name: 'Salma Rahal', slug: 'salma-rahal', drawing: 'A drawing of Salma, smiling, in a red hat and a purple shirt' },
  { name: 'Tariq Noor', slug: 'tariq-noor' },
];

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
const hikes = [
  {
    title: 'Wadi Shawka Dam loop', slug: 'wadi-shawka-dam-loop', level: 'Easy', emirate: 'Ras Al Khaimah', guides: ['salma-rahal'], hours: 3.5, priceAed: 200,
    summary: 'A loop from the dam. You walk along the wadi, climb to the ridge and come back along the top.',
    meetingPoint: 'Shawka Dam car park',
    photo: 'dam', photos: ['pools', 'path', 'sunrise', 'peak'],
    weeks: [{ in: -1, day: 'Saturday', going: 9 }, { in: 0, day: 'Saturday', going: 5 }, { in: 2, day: 'Saturday', going: 2 }],
  },
  {
    title: 'Al Rabi hill', slug: 'al-rabi-hill', level: 'Easy', emirate: 'Sharjah', area: 'Khor Fakkan', guides: ['salma-rahal'], hours: 2.5, priceAed: 150,
    summary: 'A short hike up a hill beside Khor Fakkan. You can see the town and the sea from the top.',
    meetingPoint: 'Al Rabi trail car park, Khor Fakkan',
    photo: 'khor', photos: ['rafisah'],
    weeks: [{ in: 0, day: 'Sunday', going: 11 }],
  },
  {
    title: 'Hidden Oasis loop', slug: 'hidden-oasis-loop', level: 'Hard', emirate: 'Ras Al Khaimah', guides: ['tariq-noor', 'joel-mercado'], hours: 6, priceAed: 250,
    summary: 'Our longest and highest hike. It goes past the palms in Wadi Jib and up to a high ridge.',
    meetingPoint: 'The start of the track in Wadi Jib',
    photo: 'palms', photos: ['gorge', 'terraces'],
    weeks: [{ in: 1, day: 'Saturday', going: 7 }],
  },
  {
    title: 'Hatta ridge loop', slug: 'hatta-ridge-loop', level: 'Moderate', emirate: 'Dubai', area: 'Hatta', guides: ['joel-mercado'], hours: 2.5, priceAed: 150,
    summary: 'A short hike with a steep climb. It starts near the town and goes up to the ridge.',
    meetingPoint: 'Hatta Wadi Hub',
    photo: 'hatta', photos: ['valley'],
    weeks: [{ in: 1, day: 'Sunday', going: 3 }],
  },
];

const terrain = {
  'wadi-shawka-dam-loop': require('./terrain/wadi-shawka-dam-loop.json'),
  'al-rabi-hill': require('./terrain/al-rabi-hill.json'),
  'hidden-oasis-loop': require('./terrain/hidden-oasis-loop.json'),
  'hatta-ridge-loop': require('./terrain/hatta-ridge-loop.json'),
};
const routes = require('./routes.json');

const trips = hikes.map((hike) => ({
  ...usual,
  ...hike,
  elevation: routes[hike.slug].map(([km, metres]) => ({ km, metres })),
  map: { terrain: terrain[hike.slug] },
}));

/** The Saturday or Sunday of a weekend counted from the next one after today. Both are written as YYYY-MM-DD. */
function weekendDate({ in: weeks, day }, today) {
  const date = new Date(today);
  const daysToSaturday = (6 - date.getUTCDay() + 7) % 7 || 7;
  date.setUTCDate(date.getUTCDate() + daysToSaturday + weeks * 7 + (day === 'Sunday' ? 1 : 0));
  return date.toISOString().slice(0, 10);
}

/** The date in the UAE now, as YYYY-MM-DD. */
const todayInUae = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(new Date());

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

module.exports = { guides, trips, homepage, photos: require('./photos.json'), weekendDate, todayInUae };
