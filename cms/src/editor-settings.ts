import type { Core, UID } from '@strapi/strapi';

/** The name an editor sees for each field, with a short hint where a field is easy to get wrong. */
type Fields = Record<string, string | [label: string, hint: string]>;
type Settings = {
  /** The field Strapi uses as the title of a closed row or of the page. */
  row?: string;
  fields: Fields;
};

const WEB_ADDRESS = 'Web address name';

const contentTypes: Partial<Record<UID.ContentType, Settings>> = {
  'api::trip.trip': {
    fields: {
      title: 'Name of the hike',
      slug: [WEB_ADDRESS, 'The end of the page address, such as al-rabi-hill. If you change it, old links stop working.'],
      level: 'Level',
      emirate: 'Emirate',
      area: ['Area', 'The nearest town or mountain, such as Khor Fakkan.'],
      photo: 'Main photo',
      photos: 'More photos',
      summary: ['Short summary', 'One sentence. Search results show it too.'],
      description: 'Full description',
      startTime: ['Start time', 'The time people meet, in UAE time.'],
      hours: ['Length in hours', 'Use a point for half hours, such as 3.5.'],
      priceAed: ['Price in AED', 'For each person.'],
      meetingPoint: 'Meeting point',
      whatToBring: 'What to bring',
      guide: 'Guide',
      departures: ['Dates', 'A date leaves the website by itself on the day of the hike.'],
      elevation: [
        'Heights along the route',
        'Add points from the start to the end. The website draws the height chart and works out the distance from them.',
      ],
      map: 'Map',
      stops: ['Stops along the route', 'Places to know about, such as the highest point.'],
    },
  },
  'api::guide.guide': {
    fields: {
      name: 'Name',
      slug: [WEB_ADDRESS, 'Made from the name. The website doesn’t use it yet.'],
      bio: ['About this guide', 'One or two sentences.'],
      photo: ['Photo', 'The website doesn’t show it yet.'],
      trips: 'Hikes this guide leads',
    },
  },
  'api::homepage.homepage': {
    row: 'headline',
    fields: {
      announcement: ['Announcement', 'A short line above the list of hikes. Leave it empty to hide it.'],
      headline: 'Headline',
      intro: 'Introduction',
      photos: ['Photos at the top', 'A phone shows only the first 2.'],
      facts: ['Short facts', 'Shown under the photos at the top.'],
      sections: ['Sections', 'Everything below the short facts. Add, remove or drag them into another order.'],
      seo: 'Search and sharing',
    },
  },
};

const components: Partial<Record<UID.Component, Settings>> = {
  'trip.departure': {
    row: 'date',
    fields: { date: ['Date', 'The day of the hike.'], isFull: 'This date is full' },
  },
  'trip.elevation-point': {
    row: 'km',
    fields: {
      km: ['Distance from the start, in km', 'Use a point, such as 1.6. The first one is 0.'],
      metres: ['Height, in metres', 'Height above the sea.'],
    },
  },
  'trip.stop': {
    row: 'title',
    fields: { km: ['Distance from the start, in km', 'Use a point, such as 1.6.'], title: 'Name', text: 'Short text' },
  },
  'trip.item': {
    row: 'name',
    fields: { picture: 'Picture', name: 'Name', note: 'Short note' },
  },
  'trip.map': {
    fields: {
      image: 'Map picture',
      line: ['Route on the map', 'A list of points made outside Strapi. Ask a developer before you change it.'],
    },
  },
  'section.hikes': {
    row: 'title',
    fields: { title: ['Title', 'The website shows this section once, even if you add it twice.'] },
  },
  'section.dates': {
    row: 'title',
    fields: { title: 'Title of the list of dates', climbsTitle: 'Title of the drawings of the climbs' },
  },
  'section.photos': {
    fields: { photos: ['Photos', 'About 6 fill a wide screen. On a phone people swipe through them.'] },
  },
  'section.morning': {
    row: 'title',
    fields: {
      title: 'Title',
      text: 'Short text',
      trip: ['Hike', 'Choose a hike with stops. The times come from its start time and length.'],
    },
  },
  'section.questions': {
    row: 'title',
    fields: {
      title: 'Title',
      text: 'Short text',
      questions: 'Questions',
      bringTitle: 'Title of the packing list',
      bring: ['What to bring', 'Leave it empty to show only the questions.'],
    },
  },
  'section.question': {
    row: 'question',
    fields: { question: 'Question', answer: ['Answer', 'Leave an empty line to start a new paragraph.'] },
  },
  'section.guides': {
    row: 'title',
    fields: {
      title: ['Title', 'The website shows this section once, even if you add it twice.'],
      photo: ['Photo', 'A photo of a group on a hike.'],
    },
  },
  'section.text': {
    row: 'title',
    fields: { title: 'Title', text: ['Text', 'Leave an empty line to start a new paragraph.'] },
  },
  'shared.photo': {
    row: 'caption',
    fields: {
      image: 'Picture',
      caption: 'Caption',
      credit: ['Credit', 'Who took the photo, and the licence.'],
      creditUrl: ['Link for the credit', 'It has to start with https://'],
    },
  },
  'shared.fact': {
    row: 'value',
    fields: { value: ['Large words', 'Such as “4 routes”.'], label: ['Small words under them', 'Such as “from easy to hard”.'] },
  },
  'shared.seo': {
    fields: {
      title: ['Page title', 'Shown in search results and on the browser tab.'],
      description: ['Page description', 'Shown under the title in search results.'],
    },
  },
};

/**
 * Strapi keeps these names in its database, not in the project. Writing them each time it starts
 * keeps every install the same. Strapi skips the write when nothing changed.
 */
export async function applyEditorSettings(strapi: Core.Strapi) {
  const manager = strapi.plugin('content-manager');
  const apply = async (kind: 'content-types' | 'components', uid: string, { row, fields }: Settings) => {
    const service = manager.service(kind);
    const model = kind === 'components' ? service.findComponent(uid) : service.findContentType(uid);
    const { settings, metadatas, layouts } = await service.findConfiguration(model);
    for (const [name, text] of Object.entries(fields)) {
      if (!metadatas[name]) throw new Error(`${uid} has no field called ${name}. Check src/editor-settings.ts.`);
      const [label, description] = typeof text === 'string' ? [text, ''] : text;
      metadatas[name].edit = { ...metadatas[name].edit, label, description };
      metadatas[name].list = { ...metadatas[name].list, label };
    }
    if (row) settings.mainField = row;
    await service.updateConfiguration(model, { settings, metadatas, layouts });
  };

  for (const [uid, settings] of Object.entries(contentTypes)) await apply('content-types', uid, settings);
  for (const [uid, settings] of Object.entries(components)) await apply('components', uid, settings);
}
