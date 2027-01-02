import { test as base, expect, type APIRequestContext, type BrowserContext } from "@playwright/test";

/** A date in the UAE, counted from today, as YYYY-MM-DD. */
export function daysFromNow(days: number) {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(date);
}

/** The way the website writes a date: "Saturday 2 January", or "Sat 2 Jan" on a button. */
export function asShown(date: string, length: "long" | "short" = "long") {
  const options = { weekday: length, day: "numeric", month: length, timeZone: "UTC" } as const;
  return new Intl.DateTimeFormat("en-GB", options).format(new Date(date)).replace(",", "");
}

/** Skips the message about the demo, as for someone who has already read it. */
export async function skipDemoMessage(context: BrowserContext) {
  await context.addInitScript(() => localStorage.setItem("early-boots-demo-seen", "yes"));
}

type Trip = { documentId: string; title: string; slug: string };
type Section = { __component: string; [field: string]: unknown };
/** Without a number, nobody is going yet. */
type Departure = { date: string; going?: number };

const HOMEPAGE = `${process.env.STRAPI_URL}/content-manager/single-types/api::homepage.homepage`;
const GUIDES = `${process.env.STRAPI_URL}/content-manager/collection-types/api::guide.guide`;
const TRIPS = `${process.env.STRAPI_URL}/content-manager/collection-types/api::trip.trip`;

/** Changes content the way the Strapi editor does, without clicking through it. */
class Strapi {
  constructor(
    private request: APIRequestContext,
    private headers: { Authorization: string },
  ) {}

  async publishTrip(trip: { title: string; departures: Departure[]; guides?: string[] }): Promise<Trip> {
    const guides = await Promise.all((trip.guides ?? []).map((name) => this.guideId(name)));
    const slug = `${trip.title.toLowerCase().replaceAll(" ", "-")}-${Date.now()}`;
    const response = await this.request.post(`${TRIPS}/actions/publish`, {
      headers: this.headers,
      data: {
        slug,
        level: "Moderate",
        emirate: "Fujairah",
        summary: "A route made by the browser checks.",
        startTime: "07:00:00.000",
        hours: 3,
        priceAed: 100,
        groupSize: 11,
        included: "A guide\n\nFirst aid",
        meetingPoint: "The car park",
        whatToBring: [{ picture: "Water", name: "Water" }],
        elevation: [
          { km: 0, metres: 100 },
          { km: 2, metres: 300 },
          { km: 4, metres: 100 },
        ],
        title: trip.title,
        guides: { set: guides },
        departures: trip.departures.map(({ date, going = 0 }) => ({ date, going })),
      },
    });
    expect(response.ok(), await response.text()).toBe(true);
    return (await response.json()).data;
  }

  private async guideId(name: string): Promise<string> {
    const response = await this.request.get(GUIDES, { headers: this.headers, params: { _q: name } });
    const { results } = await response.json();
    expect(results).toHaveLength(1);
    return results[0].documentId;
  }

  /** Publishes a guide again, as an editor would after a change to them. */
  async republishGuide(name: string) {
    const response = await this.request.post(`${GUIDES}/${await this.guideId(name)}/actions/publish`, {
      headers: this.headers,
      data: {},
    });
    expect(response.ok(), await response.text()).toBe(true);
  }

  /** Gives a guide the photo another guide has, or none, and publishes the change. */
  async publishGuidePhoto(name: string, from: string | null) {
    let photo: number | null = null;
    if (from) {
      const { photo: other } = await this.read(`${GUIDES}/${await this.guideId(from)}`);
      photo = other.id;
    }
    const response = await this.request.post(`${GUIDES}/${await this.guideId(name)}/actions/publish`, {
      headers: this.headers,
      data: { photo },
    });
    expect(response.ok(), await response.text()).toBe(true);
  }

  async findTrip(title: string): Promise<Trip> {
    const response = await this.request.get(TRIPS, { headers: this.headers, params: { _q: title } });
    const { results } = await response.json();
    expect(results).toHaveLength(1);
    return results[0];
  }

  async unpublish({ documentId }: Trip) {
    const response = await this.request.post(`${TRIPS}/${documentId}/actions/unpublish`, {
      headers: this.headers,
      data: {},
    });
    expect(response.ok(), await response.text()).toBe(true);
  }

  async republish({ documentId }: Trip) {
    const response = await this.request.post(`${TRIPS}/${documentId}/actions/publish`, {
      headers: this.headers,
      data: {},
    });
    expect(response.ok(), await response.text()).toBe(true);
  }

  async homepageSections(): Promise<Section[]> {
    return (await this.read(HOMEPAGE)).sections;
  }

  async publishSections(sections: Section[]) {
    const response = await this.request.post(`${HOMEPAGE}/actions/publish`, {
      headers: this.headers,
      data: { sections },
    });
    expect(response.ok(), await response.text()).toBe(true);
  }

  /** Saves sections without publishing them. */
  async saveSections(sections: Section[]) {
    const response = await this.request.put(HOMEPAGE, { headers: this.headers, data: { sections } });
    expect(response.ok(), await response.text()).toBe(true);
  }

  /** Puts sections back after they were removed. Strapi needs them as new ones, so without their ids. */
  async restoreSections(sections: Section[]) {
    await this.publishSections(sections.map((section) => ({ ...section, id: undefined })));
  }

  /** The name Strapi shows for every field of our own content, next to its name in the code. */
  async fieldNames() {
    const names: { code: string; shown: string }[] = [];
    for (const kind of ["content-types", "components"]) {
      const url = `${process.env.STRAPI_URL}/content-manager/${kind}`;
      const models: { uid: string }[] = (await this.read(url)).filter(
        ({ uid }: { uid: string }) => kind === "components" || uid.startsWith("api::"),
      );
      for (const { uid } of models) {
        const configuration = await this.read(`${url}/${uid}/configuration`);
        const { layouts, metadatas } = kind === "components" ? configuration.component : configuration.contentType;
        for (const { name } of layouts.edit.flat()) {
          names.push({ code: `${uid} ${name}`, shown: `${uid} ${metadatas[name].edit.label}` });
        }
      }
    }
    return names;
  }

  private async read(url: string) {
    const response = await this.request.get(url, { headers: this.headers });
    expect(response.ok(), await response.text()).toBe(true);
    return (await response.json()).data;
  }

  async remove({ documentId }: Trip) {
    await this.request.delete(`${TRIPS}/${documentId}`, { headers: this.headers });
  }
}

type Fixtures = {
  /** Turn this off to see the message about the demo. */
  demoSeen: boolean;
  strapi: Strapi;
  /** Publishes a trip that is removed when the test ends. */
  publishTrip: Strapi["publishTrip"];
  /** Changes the homepage sections, which are put back when the test ends. */
  changeSections: (change: (sections: Section[]) => Section[]) => Promise<void>;
};

export const test = base.extend<Fixtures, { editorToken: string }>({
  demoSeen: [true, { option: true }],
  context: async ({ context, demoSeen }, use) => {
    if (demoSeen) await skipDemoMessage(context);
    await use(context);
  },
  // Strapi limits how often someone can sign in, so each worker does it once.
  editorToken: [
    async ({ playwright }, use) => {
      const request = await playwright.request.newContext();
      const response = await request.post(`${process.env.STRAPI_URL}/admin/login`, {
        data: { email: process.env.EDITOR_EMAIL, password: process.env.EDITOR_PASSWORD },
      });
      expect(response.ok(), await response.text()).toBe(true);
      await use((await response.json()).data.token);
      await request.dispose();
    },
    { scope: "worker" },
  ],
  strapi: async ({ playwright, editorToken }, use) => {
    const request = await playwright.request.newContext();
    await use(new Strapi(request, { Authorization: `Bearer ${editorToken}` }));
    await request.dispose();
  },
  publishTrip: async ({ strapi }, use) => {
    const made: Trip[] = [];
    await use(async (trip) => {
      const published = await strapi.publishTrip(trip);
      made.push(published);
      return published;
    });
    for (const trip of made) await strapi.remove(trip);
  },
  changeSections: async ({ strapi }, use) => {
    const before = await strapi.homepageSections();
    await use(async (change) => strapi.publishSections(change(before)));
    await strapi.restoreSections(before);
  },
});

export { expect };
