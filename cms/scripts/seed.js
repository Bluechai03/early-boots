// Fills an empty Strapi with the sample hiking company, a read-only API token and the
// webhook that tells the website when content changes. Run once: npm run seed
const fs = require('node:fs');
const path = require('node:path');
const { createStrapi, compileStrapi } = require('@strapi/strapi');

const samples = path.resolve(__dirname, '../sample-content');
const { guides, trips, homepage, photos: photoDetails, weekendDate, todayInUae } = require('../sample-content/content.js');

/** Adds a picture to Strapi's media library and returns its id. */
async function upload(strapi, file, alternativeText) {
  const filepath = path.join(samples, file);
  const [{ id }] = await strapi.plugin('upload').service('upload').upload({
    data: { fileInfo: { name: path.basename(file), alternativeText } },
    files: { filepath, originalFilename: path.basename(file), mimetype: file.endsWith('.png') ? 'image/png' : 'image/jpeg', size: fs.statSync(filepath).size },
  });
  return id;
}

async function seed(strapi) {
  if ((await strapi.documents('api::guide.guide').count({})) > 0) {
    throw new Error('This Strapi already has guides, so nothing was added.');
  }

  const guideIds = {};
  for (const { drawing, ...data } of guides) {
    if (drawing) data.photo = await upload(strapi, `guides/${data.slug}.png`, drawing);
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
  for (const { guides: leaders, weeks, ...trip } of trips) {
    const doc = await strapi.documents('api::trip.trip').create({
      data: {
        ...trip,
        guides: leaders.map((slug) => guideIds[slug]),
        photo: photo(trip.photo),
        photos: trip.photos.map(photo),
        departures: weeks.map(({ going, ...when }) => ({ date: weekendDate(when, todayInUae()), going })),
      },
      status: 'published',
    });
    tripIds[trip.slug] = doc.documentId;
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
