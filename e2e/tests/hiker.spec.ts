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
    const card = page.locator("#hikes").getByRole("link", { name: trip.title });
    await expect(card).toHaveCount(1, { timeout: 1000 });
    // The card skips the full date and shows the next one with space.
    await expect(card).toContainText(asShown(open));
    await expect(card).toContainText("AED 100");
    await expect(card).toContainText("1 more date");
  }).toPass();
});

test("a full hike still shows its price", async ({ page }) => {
  await page.goto("/");
  const card = page.locator("#hikes").getByRole("link", { name: "Al Rabi hill" });
  await expect(card).toContainText("(full)");
  await expect(card).toContainText("AED 120");
  await card.click();
  const header = page.locator("article header");
  await expect(header).toContainText("(full)");
  await expect(header).toContainText("AED 120 per person");
});

test("a laptop shows the date, price and level of a hike without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/hikes/wadi-shawka-dam-loop");
  await expect(page.getByText("AED 150 per person")).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("region", { name: "In short" })).toBeInViewport({ ratio: 1 });
  await page.locator("article header").getByRole("link", { name: "See dates" }).click();
  await expect(page.getByRole("complementary", { name: "Dates" })).toBeInViewport({ ratio: 1 });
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
    await page.getByRole("button", { name: "Show all hikes" }).click();
    await expect(page.locator("#hikes").getByRole("link").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "All", exact: true })).toHaveAttribute("aria-pressed", "true");
  } finally {
    await strapi.republish(onlyHardTrip);
  }
  await expect(async () => {
    await page.goto("/");
    await expect(page.locator("#hikes").getByRole("link", { name: onlyHardTrip.title })).not.toHaveCount(0, { timeout: 1000 });
  }).toPass();
});

for (const motion of ["no-preference", "reduce"] as const) {
  test(`opening a hike and going back returns to its card (motion: ${motion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion });
    // Note which photos move each time the page changes.
    await page.addInitScript(() => {
      const moved: string[] = [];
      Object.assign(window, { moved });
      const start = document.startViewTransition.bind(document);
      document.startViewTransition = (update) => {
        const transition = start(update);
        transition.ready.then(
          () => {
            for (const { effect } of document.getAnimations()) {
              const name = (effect as KeyframeEffect).pseudoElement?.match(/group\((photo-.+)\)/)?.[1];
              if (name) moved.push(name);
            }
          },
          (reason) => moved.push(String(reason)),
        );
        return transition;
      };
    });
    const moved = () => page.evaluate(() => (window as unknown as { moved: string[] }).moved);
    const photo = "photo-hatta-ridge-loop";

    // Right after a publish, Next.js has to make the hike page again. The first person to open it
    // gets the page without the moving photo, so this visit is that first person.
    await page.goto("/hikes/hatta-ridge-loop");
    await page.goto("/");
    const card = page.locator("#hikes").getByRole("link", { name: "Hatta ridge loop" });
    // Only photos that are on the screen move.
    await card.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
    // Next.js fetches a hike page when its card comes on the screen. Let that finish, as it would for a person.
    await page.waitForLoadState("networkidle");
    await card.click();
    await expect(page.getByRole("heading", { level: 1, name: "Hatta ridge loop" })).toBeInViewport();
    await expect.poll(moved).toEqual(motion === "reduce" ? [] : [photo]);

    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Hikes" }).click();
    await expect(page).toHaveURL(/\/#hatta-ridge-loop$/);
    await expect(card).toBeInViewport({ ratio: 0.5 });
    await expect.poll(moved).toEqual(motion === "reduce" ? [] : [photo, photo]);
  });
}

test("the site works in a browser without page transitions", async ({ page }) => {
  await page.addInitScript(() => Object.assign(document, { startViewTransition: undefined }));
  await page.goto("/");
  await page.getByRole("button", { name: "Moderate" }).click();
  await page.locator("#hikes").getByRole("link", { name: "Hatta ridge loop" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Hatta ridge loop" })).toBeInViewport();
});

test("the chart and the stops move along the same route", async ({ page }) => {
  await page.goto("/hikes/wadi-shawka-dam-loop");
  const slider = page.getByRole("slider", { name: "Move along the route" });
  const stop = (name: string) => page.getByRole("button", { name });

  await slider.fill("0");
  await expect(slider).toHaveAttribute("aria-valuetext", /^0 km from the start/);
  await expect(stop("0 km The dam")).toHaveAttribute("aria-current", "true");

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

test("a hiker opens an answer, and every date leads to its hike", async ({ page }) => {
  await page.goto("/");
  const answer = page.getByText("We cancel the hike if heavy rain is expected");
  await expect(answer).toBeHidden();
  await page.getByText("What happens if it rains?").focus();
  await page.keyboard.press("Enter");
  await expect(answer).toBeVisible();

  const dates = page.getByRole("region", { name: "All dates" }).getByRole("link");
  await expect(dates.filter({ hasText: "Full" }).first()).toBeVisible();
  await dates.filter({ hasText: "Hidden Oasis loop" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Hidden Oasis loop" })).toBeInViewport();
});

test("every photo is credited", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Photo and map credits" }).click();
  await expect(page.getByRole("heading", { name: "Credits" })).toBeVisible();
  const credits = page.getByRole("main").getByRole("listitem");
  // The sample content has 16 different photos.
  await expect(credits).toHaveCount(16);
  await expect(credits.filter({ has: page.locator("a[href^='https://']") })).toHaveCount(16);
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

test("the homepage shows the sections in the order chosen in Strapi", async ({ page, changeSections }) => {
  const headings = page.getByRole("main").getByRole("heading", { level: 2 });
  await page.goto("/");
  await expect(headings).toHaveText([
    "Next hikes",
    "All dates",
    "Compare the climbs",
    "One morning, hour by hour",
    "Your first hike",
    "What to bring",
    "Your guides",
  ]);

  const text = (title: string) => ({ __component: "section.text", title, text: "First line.\n\nSecond line." });
  await changeSections((sections) => [
    text("Text one"),
    text("Text two"),
    ...sections.filter(({ __component }) => __component === "section.hikes"),
  ]);
  await expect(async () => {
    await page.goto("/");
    await expect(headings).toHaveText(["Text one", "Text two", "Next hikes"], { timeout: 1000 });
  }).toPass();
  // The headline can't be moved, and the top only links to sections that are there.
  await expect(page.getByRole("main").getByRole("heading").first()).toHaveText("Small guided hikes in the UAE mountains");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveText(["Hikes"]);
});
