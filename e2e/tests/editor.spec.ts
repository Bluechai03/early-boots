import { daysFromNow, expect, test } from "./strapi";

test("a draft stays off the website until it is published", async ({ page, context, publishTrip }) => {
  const trip = await publishTrip({ title: "Draft check", departures: [{ date: daysFromNow(9) }] });
  const editor = `${process.env.STRAPI_URL}/admin/content-manager/collection-types/api::trip.trip/${trip.documentId}`;

  // A second visitor who isn't signed in to anything and never opens a preview.
  const visitor = await (await context.browser()!.newContext()).newPage();
  const livePrice = async () => {
    await visitor.goto(`${process.env.CLIENT_URL}/hikes/${trip.slug}`);
    return visitor.locator("article header").getByText(/^AED \d+$/).textContent();
  };
  expect(await livePrice()).toBe("AED 100");

  await page.goto(editor);
  // Strapi shows a short tour the first time.
  await page.addLocatorHandler(page.getByRole("button", { name: "Skip" }), (skip) => skip.click());
  await page.locator('input[name="priceAed"]').fill("175");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved document")).toBeVisible();
  // Make the website fetch everything again, so an old saved copy can't hide a leaked draft.
  const refreshed = await context.request.post(`${process.env.CLIENT_URL}/api/revalidate`, {
    headers: { Authorization: `Bearer ${process.env.REVALIDATE_SECRET}` },
  });
  expect(refreshed.ok()).toBe(true);
  expect(await livePrice()).toBe("AED 100");

  await page.getByRole("link", { name: "Open preview" }).click();
  const preview = page.frameLocator("iframe");
  await expect(preview.getByText("You’re previewing unpublished changes.")).toBeVisible();
  await expect(preview.locator("article header").getByText("AED 175")).toBeVisible();

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Published document")).toBeVisible();
  await expect.poll(livePrice).toBe("AED 175");
  await visitor.context().close();
});

test("an unpublished trip leaves the website", async ({ page, publishTrip, strapi }) => {
  const trip = await publishTrip({ title: "Unpublish check", departures: [{ date: daysFromNow(9) }] });
  await expect(async () => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: trip.title })).toBeVisible({ timeout: 1000 });
  }).toPass();

  await strapi.unpublish(trip);
  await expect(async () => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Next hikes" })).toBeVisible();
    await expect(page.getByRole("link", { name: trip.title })).toHaveCount(0, { timeout: 1000 });
  }).toPass();
  await page.goto(`/hikes/${trip.slug}`);
  await expect(page.getByRole("heading", { name: "We can’t find that page" })).toBeVisible();
});
