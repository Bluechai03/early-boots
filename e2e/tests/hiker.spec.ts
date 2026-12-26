import { asShown, daysFromNow, expect, test } from "./strapi";

test("past dates are hidden and full dates are marked", async ({ page, publishTrip }) => {
  const [past, full, open] = [daysFromNow(-3), daysFromNow(10), daysFromNow(20)];
  const trip = await publishTrip({
    title: "Dates check",
    departures: [{ date: open }, { date: past }, { date: full, isFull: true }],
  });

  await page.goto(`/hikes/${trip.slug}`);
  const dates = page.getByRole("complementary", { name: "Dates and facts" }).getByRole("listitem");
  await expect(dates).toHaveText([`${asShown(full)}Full`, `${asShown(open)}Space left`]);

  await expect(async () => {
    await page.goto("/");
    const hikes = page.getByRole("link", { name: trip.title });
    await expect(hikes).toHaveCount(2, { timeout: 1000 });
    await expect(hikes.first()).toContainText("Full");
    await expect(hikes.last()).toContainText("AED 100");
  }).toPass();
});

test("the level filter shows only matching hikes", async ({ page }) => {
  await page.goto("/");
  const hikes = page.locator("#hikes").getByRole("listitem");
  const all = await hikes.count();

  await page.getByRole("button", { name: "Easy" }).click();
  await expect(page.getByRole("button", { name: "Easy" })).toHaveAttribute("aria-pressed", "true");
  const easy = await hikes.count();
  expect(easy).toBeGreaterThan(0);
  expect(easy).toBeLessThan(all);
  await expect(hikes.filter({ hasText: "Easy" })).toHaveCount(easy);

  await page.getByRole("button", { name: "All levels" }).click();
  await expect(hikes).toHaveCount(all);
});

test("a level with no dates says so", async ({ page, strapi }) => {
  const onlyHardTrip = await strapi.findTrip("The long ridge");
  await strapi.unpublish(onlyHardTrip);
  try {
    await expect(async () => {
      await page.goto("/");
      await page.getByRole("button", { name: "Hard" }).click();
      await expect(page.getByText("There are no dates here yet.")).toBeVisible({ timeout: 1000 });
    }).toPass();
  } finally {
    await strapi.republish(onlyHardTrip);
  }
  await expect(async () => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: onlyHardTrip.title })).not.toHaveCount(0, { timeout: 1000 });
  }).toPass();
});

test("a hike that doesn't exist leads back to the current hikes", async ({ page }) => {
  await page.goto("/hikes/not-a-real-hike");
  await expect(page.getByRole("heading", { name: "We can’t find that page" })).toBeVisible();
  await page.getByRole("link", { name: "See the next hikes" }).click();
  await expect(page.getByRole("heading", { name: "Next hikes" })).toBeVisible();
});

test("preview and refresh need the right secret", async ({ request }) => {
  const noRedirect = { maxRedirects: 0 };
  expect((await request.get("/api/preview?path=/", noRedirect)).status()).toBe(401);
  expect((await request.get("/api/preview?path=/&secret=wrong", noRedirect)).status()).toBe(401);
  expect((await request.post("/api/revalidate")).status()).toBe(401);
  expect((await request.post("/api/revalidate", { headers: { Authorization: "Bearer wrong" } })).status()).toBe(401);

  const secret = process.env.PREVIEW_SECRET!;
  const elsewhere = await request.get("/api/preview", { ...noRedirect, params: { secret, path: "//example.com" } });
  expect(elsewhere.status()).toBe(400);
});
