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
      summary: ['Short summary', 'One or two sentences. Search results show them too.'],
      startTime: ['Start time', 'The time people meet, in UAE time.'],
      hours: ['Length in hours', 'Use a point for half hours, such as 3.5.'],
      priceAed: ['Price in AED', 'For each person.'],
      groupSize: ['Places in a group', 'Up to 11, not counting the guide.'],
      meetingPoint: 'Meeting point',
      included: ['Included in the price', 'One thing on each line.'],
      notIncluded: ['Not included', 'One thing on each line.'],
      whatToBring: 'What to bring',
      guides: ['Guides', 'Put the lead guide first.'],
      departures: ['Dates', 'A date leaves the website by itself on the day of the hike.'],
      map: ['3D map', 'Heights and a route made outside Strapi. Ask a developer to make one for a new hike.'],
      elevation: [
        'Heights along the route',
        'Used when the hike has no 3D map. Add points from the start to the end, and the website draws the height chart from them.',
      ],
    },
  },
  'api::guide.guide': {
    fields: {
      name: 'Name',
      slug: [WEB_ADDRESS, 'Made from the name. The website doesn’t use it yet.'],
      photo: ['Photo', 'Write a short description as its alternative text, for people who can’t see it.'],
      trips: 'Hikes this guide leads',
    },
  },
  'api::homepage.homepage': {
    row: 'headline',
    fields: {
      headline: 'Headline',
      choicesTitle: 'Question above the buttons',
      choices: ['Kinds of hike', 'Buttons that each suggest one hike. The first one is chosen when the page opens.'],
      sections: ['Sections', 'Everything below the maps. Add, remove or drag them into another order.'],
      seo: 'Search and sharing',
    },
  },
};

const components: Partial<Record<UID.Component, Settings>> = {
  'trip.departure': {
    row: 'date',
    fields: { date: ['Date', 'The day of the hike.'], going: ['People going', 'When this reaches the places in a group, the date shows as full.'] },
  },
  'trip.elevation-point': {
    row: 'km',
    fields: {
      km: ['Distance from the start, in km', 'Use a point, such as 1.6. The first one is 0.'],
      metres: ['Height, in metres', 'Height above the sea.'],
    },
  },
  'trip.item': {
    row: 'name',
    fields: { picture: 'Picture', name: 'Name', note: 'Short note' },
  },
  'trip.map': {
    fields: { terrain: ['Map data', 'Made outside Strapi. Ask a developer before you change it.'] },
  },
  'homepage.choice': {
    row: 'label',
    fields: {
      picture: 'Picture',
      label: 'Words on the button',
      trip: ['Hike', 'The button is hidden while this hike has no dates.'],
      reason: ['Why this hike', 'One or two short sentences.'],
    },
  },
  'section.hikes': {
    row: 'title',
    fields: { title: ['Title', 'The website shows this section once, even if you add it twice.'] },
  },
  'section.climbs': {
    row: 'title',
    fields: { title: 'Title' },
  },
  'section.questions': {
    row: 'title',
    fields: {
      title: 'Title',
      questions: 'Questions',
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
