import { daysFromNow, expect, test } from "./strapi";

test("a draft stays off the website until it is published", async ({ page, context, publishTrip }) => {
  const trip = await publishTrip({ title: "Draft check", departures: [{ date: daysFromNow(9) }] });
  const editor = `${process.env.STRAPI_URL}/admin/content-manager/collection-types/api::trip.trip/${trip.documentId}`;

  // A second visitor who isn't signed in to anything and never opens a preview.
  const visitor = await (await context.browser()!.newContext()).newPage();
  const livePrice = async () => {
    await visitor.goto(`${process.env.CLIENT_URL}/hikes/${trip.slug}`);
    return visitor.getByRole("button", { name: /^Book for/ }).textContent();
  };
  expect(await livePrice()).toBe("Book for AED 100");

  await page.goto(editor);
  // Strapi shows a short tour the first time.
  await page.addLocatorHandler(page.getByRole("button", { name: "Skip" }), (skip) => skip.click());
  await page.getByRole("textbox", { name: "Price in AED" }).fill("175");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved document")).toBeVisible();
  // Make the website fetch everything again, so an old saved copy can't hide a leaked draft.
  const refreshed = await context.request.post(`${process.env.CLIENT_URL}/api/revalidate`, {
    headers: { Authorization: `Bearer ${process.env.REVALIDATE_SECRET}` },
  });
  expect(refreshed.ok()).toBe(true);
  expect(await livePrice()).toBe("Book for AED 100");

  await page.getByRole("link", { name: "Open preview" }).click();
  const preview = page.frameLocator("iframe");
  await expect(preview.getByText("You’re previewing unpublished changes.")).toBeVisible();
  await expect(preview.getByRole("button", { name: "Book for AED 175", includeHidden: true })).toBeVisible();

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Published document")).toBeVisible();
  await expect.poll(livePrice).toBe("Book for AED 175");
  await visitor.context().close();
});

test("an unpublished trip leaves the website", async ({ page, publishTrip, strapi }) => {
  const trip = await publishTrip({ title: "Unpublish check", departures: [{ date: daysFromNow(9) }] });
  await expect(async () => {
    await page.goto("/");
    await expect(page.locator("#hikes").getByRole("link", { name: trip.title })).toBeVisible({ timeout: 1000 });
  }).toPass();

  await strapi.unpublish(trip);
  await expect(async () => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Next hikes" })).toBeVisible();
    await expect(page.locator("#hikes").getByRole("link", { name: trip.title })).toHaveCount(0, { timeout: 1000 });
  }).toPass();
  await page.goto(`/hikes/${trip.slug}`);
  await expect(page.getByRole("heading", { name: "We can’t find that page" })).toBeVisible();
});

test("the editor uses plain names, and closed rows say what is in them", async ({ page, publishTrip }) => {
  const date = daysFromNow(9);
  const trip = await publishTrip({ title: "Names check", departures: [{ date }] });
  const manager = `${process.env.STRAPI_URL}/admin/content-manager`;
  await page.addLocatorHandler(page.getByRole("button", { name: "Skip" }), (skip) => skip.click());

  await page.goto(`${manager}/collection-types/api::trip.trip/${trip.documentId}`);
  await expect(page.getByLabel("Name of the hike")).toHaveValue(trip.title);
  await expect(page.getByLabel("Price in AED")).toBeVisible();
  await expect(page.getByText("The time people meet, in UAE time.")).toBeVisible();
  await expect(page.getByText("If you change it, old links stop working.")).toBeVisible();
  await expect(page.getByText("A date leaves the website by itself on the day of the hike.")).toBeVisible();
  await expect(page.getByText("Used when the hike has no 3D map.")).toBeVisible();

  await expect(page.getByRole("button", { name: date, exact: true })).toBeVisible();
  for (const km of ["0", "2", "4"]) {
    await expect(page.getByRole("button", { name: km, exact: true })).toBeVisible();
  }
  await page.getByRole("button", { name: date, exact: true }).click();
  await expect(page.getByLabel("People going")).toBeVisible();

  await page.goto(`${manager}/single-types/api::homepage.homepage`);
  await expect(page.getByLabel("Headline")).toBeVisible();
  // A closed section shows its type and its title.
  await expect(page.getByRole("button", { name: /Next hikes.*Next hikes/ })).toBeVisible();
});

test("every field has a plain name", async ({ strapi }) => {
  const names = await strapi.fieldNames();
  expect(names.length).toBeGreaterThan(0);
  // Without a name in editor-settings.ts, Strapi shows the code name.
  expect(names.filter(({ code, shown }) => code === shown)).toEqual([]);
});

test("a new order of homepage sections shows in the preview first", async ({ page, context, strapi }) => {
  const sections = await strapi.homepageSections();
  await strapi.saveSections(sections.toReversed());
  try {
    await page.addLocatorHandler(page.getByRole("button", { name: "Skip" }), (skip) => skip.click());
    await page.goto(`${process.env.STRAPI_URL}/admin/content-manager/single-types/api::homepage.homepage`);
    await page.getByRole("link", { name: "Open preview" }).click();
    const firstTitle = page.frameLocator("iframe").locator("main > section + section").getByRole("heading", { level: 2 }).first();
    await expect(firstTitle).toHaveText("Guides");

    const visitor = await (await context.browser()!.newContext()).newPage();
    await visitor.goto(process.env.CLIENT_URL!);
    await expect(visitor.locator("main > section + section").getByRole("heading", { level: 2 }).first()).toHaveText("Next hikes");
    await visitor.context().close();
  } finally {
    await strapi.saveSections(sections);
  }
});

test("a new question goes from Strapi to the homepage", async ({ page, context, changeSections }) => {
  await changeSections((sections) => [
    ...sections,
    {
      __component: "section.questions",
      title: "Your first hike",
      questions: [{ question: "Is there water on the way?", answer: "No." }],
    },
  ]);
  await page.addLocatorHandler(page.getByRole("button", { name: "Skip" }), (skip) => skip.click());
  await page.goto(`${process.env.STRAPI_URL}/admin/content-manager/single-types/api::homepage.homepage`);
  await page.getByRole("button", { name: /Common questions.*Your first hike/ }).click();
  await page.getByRole("button", { name: "Is there water on the way?", exact: true }).click();
  await page.getByLabel("Question", { exact: false }).last().fill("Can I bring my dog?");
  await page.getByRole("textbox", { name: "Answer" }).fill("No.\n\nThe rocks are hot.");

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Published document")).toBeVisible();
  const visitor = await context.newPage();
  await expect(async () => {
    await visitor.goto(process.env.CLIENT_URL!);
    await visitor.getByText("Can I bring my dog?").click({ timeout: 1000 });
  }).toPass();
  await expect(visitor.getByText("The rocks are hot.")).toBeVisible();
});

test("an editor adds, reorders and removes the guides of a hike", async ({ page, publishTrip }) => {
  const trip = await publishTrip({ title: "Editor guides check", departures: [{ date: daysFromNow(9) }] });
  await page.addLocatorHandler(page.getByRole("button", { name: "Skip" }), (skip) => skip.click());
  await page.goto(`${process.env.STRAPI_URL}/admin/content-manager/collection-types/api::trip.trip/${trip.documentId}`);
  await expect(page.getByText("Put the lead guide first.")).toBeVisible();
  const box = page.getByRole("combobox", { name: /^Guides/ });
  for (const name of ["Joel Mercado", "Tariq Noor"]) {
    await box.click();
    await page.getByRole("option", { name }).click();
  }

  const chosen = page.getByRole("listitem").filter({ has: page.getByRole("button", { name: "Remove" }) });
  await expect(chosen).toContainText(["Joel Mercado", "Tariq Noor"]);
  // Moves the second guide to the top with the keyboard. Strapi says each step aloud.
  await chosen.nth(1).getByRole("button", { name: "Drag" }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Space");
  await expect(chosen).toContainText(["Tariq Noor", "Joel Mercado"]);

  const guides = async () => {
    await page.getByRole("button", { name: "Publish" }).click();
    await expect(page.getByText("Published document").last()).toBeVisible();
    const site = await page.context().newPage();
    await expect(async () => {
      await site.goto(`${process.env.CLIENT_URL}/hikes/${trip.slug}`);
      await expect(site.getByRole("heading", { name: trip.title })).toBeVisible({ timeout: 1000 });
    }).toPass();
    return site;
  };
  let site = await guides();
  await expect(async () => {
    await site.reload();
    await expect(site.getByRole("definition").filter({ hasText: "Tariq Noor and Joel Mercado" })).toBeVisible({ timeout: 1000 });
  }).toPass();
  await site.close();

  await chosen.filter({ hasText: "Tariq Noor" }).getByRole("button", { name: "Remove" }).click();
  await expect(chosen).toContainText(["Joel Mercado"]);
  site = await guides();
  await expect(async () => {
    await site.reload();
    await expect(site.getByRole("definition").filter({ hasText: /^Joel Mercado$/ })).toBeVisible({ timeout: 1000 });
  }).toPass();
});

test("a guide's new photo goes to the website when it is published", async ({ page, context, strapi }) => {
  await page.goto(`${process.env.STRAPI_URL}/admin/content-manager/collection-types/api::guide.guide/create`);
  await expect(page.getByText("Write a short description as its alternative text")).toBeVisible();

  const visitor = await context.newPage();
  const tariq = visitor.locator("#guides").getByRole("listitem").filter({ hasText: "Tariq Noor" });
  const shows = async (photos: number) =>
    expect(async () => {
      await visitor.goto(`${process.env.CLIENT_URL}/`);
      await expect(tariq.locator("img")).toHaveCount(photos, { timeout: 1000 });
    }).toPass();
  await shows(0);
  await strapi.publishGuidePhoto("Tariq Noor", "Salma Rahal");
  await shows(1);
  await expect(tariq.getByRole("img", { name: /^A drawing of Salma/ })).toHaveCount(1);
  await strapi.publishGuidePhoto("Tariq Noor", null);
  await shows(0);
});
