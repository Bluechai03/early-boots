import { asShown, daysFromNow, expect, test } from "./strapi";

test("past dates are hidden and full dates are marked", async ({ page, publishTrip }) => {
  const [past, full, open] = [daysFromNow(-3), daysFromNow(10), daysFromNow(20)];
  const trip = await publishTrip({
    title: "Dates check",
    departures: [{ date: open }, { date: past }, { date: full, isFull: true }],
  });

  await page.goto(`/hikes/${trip.slug}`);
  const dates = page.getByRole("complementary", { name: "Dates" }).getByRole("listitem");
  await expect(dates).toHaveText([`${asShown(full)}Full`, `${asShown(open)}Space left`]);

  await expect(async () => {
    await page.goto("/");
    const card = page.getByRole("link", { name: trip.title });
    await expect(card).toHaveCount(1, { timeout: 1000 });
    // The card skips the full date and shows the next one with space.
    await expect(card).toContainText(asShown(open));
    await expect(card).toContainText("AED 100");
    await expect(card).toContainText("1 more date");
  }).toPass();
});

test("the level filter shows only matching hikes", async ({ page }) => {
  await page.goto("/");
  const hikes = page.locator("#hikes").getByRole("link");
  const all = await hikes.count();

  await page.getByRole("button", { name: "Easy" }).click();
  await expect(page.getByRole("button", { name: "Easy" })).toHaveAttribute("aria-pressed", "true");
  const easy = await hikes.count();
  expect(easy).toBeGreaterThan(0);
  expect(easy).toBeLessThan(all);
  await expect(hikes.filter({ hasText: "Easy" })).toHaveCount(easy);

  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(hikes).toHaveCount(all);
});

test("a level with no dates says so", async ({ page, strapi }) => {
  const onlyHardTrip = await strapi.findTrip("Hidden Oasis loop");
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

test("the chart and the stops move along the same route", async ({ page }) => {
  await page.goto("/hikes/wadi-shawka-dam-loop");
  const slider = page.getByRole("slider", { name: "Move along the route" });
  const stop = (name: string) => page.getByRole("button", { name });

  await slider.fill("0");
  await expect(slider).toHaveAttribute("aria-valuetext", /^0 km from the start/);
  await expect(stop("The dam")).toHaveAttribute("aria-current", "true");

  await stop("Highest point").click();
  await expect(slider).toHaveAttribute("aria-valuetext", "4.2 km from the start, 474 m high");
  await expect(stop("Highest point")).toHaveAttribute("aria-current", "true");

  await slider.focus();
  await page.keyboard.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", /^8.1 km from the start/);
  await expect(stop("Down to the dam")).toHaveAttribute("aria-current", "true");
});

test("a hike without photos, a map or stops still has a full page", async ({ page, publishTrip }) => {
  const trip = await publishTrip({ title: "Plain check", departures: [{ date: daysFromNow(9) }] });
  await page.goto(`/hikes/${trip.slug}`);
  await expect(page.getByRole("heading", { name: trip.title })).toBeVisible();
  const slider = page.getByRole("slider", { name: "Move along the route" });
  await slider.fill("100");
  await expect(slider).toHaveAttribute("aria-valuetext", "2 km from the start, 300 m high");
  await expect(page.getByRole("img", { name: /^Map of/ })).toHaveCount(0);
});

test("every photo is credited", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Photo and map credits" }).click();
  await expect(page.getByRole("heading", { name: "Credits" })).toBeVisible();
  // The sample content has 16 different photos.
  await expect(page.locator("main li")).toHaveCount(16);
  await expect(page.locator("main li").filter({ has: page.locator("a[href^='https://']") })).toHaveCount(16);
});

test("no page scrolls sideways on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/", "/hikes/hidden-oasis-loop", "/credits"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.body.scrollWidth), path).toBeLessThanOrEqual(360);
  }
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
