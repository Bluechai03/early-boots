import type { Page } from "@playwright/test";
import { asShown, daysFromNow, expect, test } from "./strapi";

/** Moves the slider on a page that has just opened. A move from before the page is ready for taps doesn't count, so this tries again. */
async function moveSlider(page: Page, value: string, shown: RegExp) {
  const slider = page.getByRole("slider", { name: "Your place on the route" });
  await expect(async () => {
    await slider.fill(value);
    await expect(slider).toHaveAttribute("aria-valuetext", shown, { timeout: 500 });
  }).toPass();
}

test("past dates are hidden and full dates are marked", async ({ page, publishTrip }) => {
  const [past, full, open] = [daysFromNow(-3), daysFromNow(10), daysFromNow(20)];
  const trip = await publishTrip({
    title: "Dates check",
    departures: [{ date: open, going: 2 }, { date: past }, { date: full, going: 11 }],
  });

  await page.goto(`/hikes/${trip.slug}`);
  const dates = page.getByRole("group", { name: "Dates" }).getByRole("button");
  await expect(dates).toHaveText([`${asShown(full, "short")}, full`, asShown(open, "short")]);
  // The page starts on the next date with places left.
  await expect(dates.nth(1)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("2 going, 9 places left")).toBeVisible();
  await dates.nth(0).click();
  await expect(page.getByText("11 going, full")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Book for/ })).toHaveCount(0);

  await expect(async () => {
    await page.goto("/");
    const card = page.locator("#hikes").getByRole("link", { name: trip.title });
    await expect(card).toHaveCount(1, { timeout: 1000 });
    // The card skips the full date and shows the next one with places left.
    await expect(card).toContainText(asShown(open));
    await expect(card).toContainText("AED 100");
    await expect(card).toContainText("1 more date");
  }).toPass();
});

test("a full hike still shows its price, and leads to one with places left", async ({ page }) => {
  await page.goto("/");
  const card = page.locator("#hikes").getByRole("link", { name: "Al Rabi hill" });
  await expect(card).toContainText("Full");
  await expect(card).toContainText("AED 150");
  await card.click();
  await expect(page.getByRole("heading", { level: 1, name: "Al Rabi hill" })).toBeVisible();
  await expect(page.getByText("11 going, full")).toContainText("AED 150 a person");
  await page.getByRole("link", { name: /^Wadi Shawka Dam loop, Sat/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Wadi Shawka Dam loop" })).toBeVisible();
});

test("a laptop shows the date, price and level of a hike without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/hikes/wadi-shawka-dam-loop");
  for (const text of ["Easy", "8.1 km", "Shawka Dam car park"]) {
    await expect(page.getByRole("definition").filter({ hasText: text })).toBeInViewport({ ratio: 1 });
  }
  await expect(page.getByText(/^Saturday .+, 6:45 amRas Al Khaimah$/)).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Book for AED 200" })).toBeInViewport({ ratio: 1 });
});

test("guides show in the order chosen, with the lead guide first", async ({ page, publishTrip, strapi }) => {
  // Not in the order of their names, which is how the homepage lists guides.
  const trip = await publishTrip({
    title: "Guides check",
    departures: [{ date: daysFromNow(9) }],
    guides: ["Tariq Noor", "Joel Mercado"],
  });
  const facts = page.getByRole("definition");
  await page.goto(`/hikes/${trip.slug}`);
  await expect(facts.filter({ hasText: "Tariq Noor and Joel Mercado" })).toBeVisible();
  await expect(page.getByRole("term").filter({ hasText: /^Guides$/ })).toBeVisible();

  const card = page.locator("#hikes").getByRole("link", { name: trip.title });
  await expect(async () => {
    await page.goto("/");
    await expect(card).toContainText("Tariq Noor and 1 other", { timeout: 1000 });
  }).toPass();
  // Both of them list the hike.
  for (const name of ["Joel Mercado", "Tariq Noor"]) {
    const guide = page.locator("#guides").getByRole("listitem").filter({ hasText: name });
    await expect(guide.getByRole("link", { name: /^Guides check/ })).toBeVisible();
  }

  // Publishing a guide again must not change the order on their hikes.
  await strapi.republishGuide("Joel Mercado");
  await strapi.republishGuide("Tariq Noor");
  await expect(async () => {
    await page.goto(`/hikes/${trip.slug}`);
    await expect(facts.filter({ hasText: "Tariq Noor and Joel Mercado" })).toBeVisible({ timeout: 1000 });
  }).toPass();
});

test("guides with a photo show it, and a guide without one shows a hiker", async ({ page }) => {
  await page.goto("/");
  const guide = (name: string) => page.locator("#guides").getByRole("listitem").filter({ hasText: name });
  const joel = guide("Joel Mercado").getByRole("img", { name: /^A drawing of Joel/ });
  await joel.scrollIntoViewIfNeeded();
  // It has loaded, at a size for a phone and not the whole 600 pixels.
  await expect.poll(() => joel.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  expect(await joel.evaluate((image: HTMLImageElement) => image.currentSrc)).toMatch(/[?&]w=(128|256)&/);
  await expect(guide("Salma Rahal").getByRole("img", { name: /^A drawing of Salma/ })).toHaveCount(1);
  await expect(guide("Tariq Noor").locator("img")).toHaveCount(0);
  await expect(guide("Tariq Noor").locator("svg")).toHaveCount(1);

  // Tariq and Joel lead this one.
  await page.goto("/hikes/hidden-oasis-loop");
  const fact = page.getByRole("definition").filter({ hasText: "Tariq Noor and Joel Mercado" });
  await expect(fact.getByRole("img", { name: /^A drawing of Joel/ })).toBeVisible();
  await expect(fact.locator("img")).toHaveCount(1);
  await expect(fact.locator("svg")).toHaveCount(1);
});

test("one guide is named alone, and a trip without one leaves them out", async ({ page, publishTrip }) => {
  const one = await publishTrip({ title: "One guide check", departures: [{ date: daysFromNow(9) }], guides: ["Salma Rahal"] });
  const none = await publishTrip({ title: "No guide check", departures: [{ date: daysFromNow(9) }] });
  await page.goto(`/hikes/${one.slug}`);
  await expect(page.getByRole("term").filter({ hasText: /^Guide$/ })).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: /^Salma Rahal$/ })).toBeVisible();

  await page.goto(`/hikes/${none.slug}`);
  await expect(page.getByRole("heading", { name: none.title })).toBeVisible();
  await expect(page.getByRole("term").filter({ hasText: /^Guides?$/ })).toHaveCount(0);

  const cards = page.locator("#hikes");
  await expect(async () => {
    await page.goto("/");
    await expect(cards.getByRole("link", { name: none.title })).toBeVisible({ timeout: 1000 });
    await expect(cards.getByRole("link", { name: one.title })).toContainText("Salma Rahal", { timeout: 1000 });
  }).toPass();
  await expect(cards.getByRole("link", { name: one.title })).not.toContainText(" other");
  await expect(cards.getByRole("link", { name: none.title })).not.toContainText(/Joel|Salma|Tariq/);
});

test("a kind of hike suggests one, and the website remembers it", async ({ page }) => {
  await page.goto("/");
  const kinds = page.getByRole("group", { name: "What kind of hike do you want?" });
  await kinds.getByRole("button", { name: "A hard climb" }).click();
  await expect(page.getByText("Our longest and highest hike.")).toBeVisible();
  await expect(page.getByText("the group walks at the pace of the slowest person")).toBeHidden();

  await page.reload();
  await expect(kinds.getByRole("button", { name: "A hard climb" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "Open this hike" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Hidden Oasis loop" })).toBeVisible();
  await expect(page.getByRole("slider", { name: "Your place on the route" })).toBeInViewport();
});

for (const motion of ["no-preference", "reduce"] as const) {
  test(`the maps lead to the hikes and back (motion: ${motion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.goto("/");
    const stage = page.locator("main > section").first();
    const label = stage.getByRole("link", { name: "Hatta ridge loop 4.8 km, moderate" });
    await label.click();
    await expect(page.getByRole("heading", { level: 1, name: "Hatta ridge loop" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeVisible();

    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "All hikes" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(label).toBeVisible();
  });
}

test("the chart and the buttons move the group along the same route", async ({ page }) => {
  await page.goto("/hikes/wadi-shawka-dam-loop");
  const slider = page.getByRole("slider", { name: "Your place on the route" });
  // The label on the map has the same name as the button under the chart, and does the same.
  const highest = page.getByRole("button", { name: "Highest point" });

  await moveSlider(page, "0", /^6:45 am, 0 km/);
  await highest.last().click();
  await expect(slider).toHaveAttribute("aria-valuetext", /, 474 m high$/);
  await slider.focus();
  await page.keyboard.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", /^10:15 am, 8.1 km/);
  await highest.first().click();
  await expect(slider).toHaveAttribute("aria-valuetext", /, 474 m high$/);
});

test("the group walks when someone presses Walk, and stops when they press Stop", async ({ page }) => {
  await page.goto("/hikes/wadi-shawka-dam-loop");
  const slider = page.getByRole("slider", { name: "Your place on the route" });
  await moveSlider(page, "0", /^6:45 am, 0 km/);
  await page.getByRole("button", { name: "Walk" }).click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(3);
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("button", { name: "Walk" })).toBeVisible();
  const stopped = await slider.inputValue();
  await page.waitForTimeout(400);
  expect(await slider.inputValue()).toBe(stopped);
});

test("the map colours stay the same on the next hike", async ({ page }) => {
  await page.goto("/hikes/wadi-shawka-dam-loop");
  await page.getByRole("button", { name: "Steepness" }).click();
  await expect(page.getByText("Very steep")).toBeVisible();
  await page.goto("/hikes/hatta-ridge-loop");
  await expect(page.getByRole("button", { name: "Steepness" })).toHaveAttribute("aria-pressed", "true");
});

test("the website works in a browser without 3D", async ({ page }) => {
  await page.addInitScript(() => Object.assign(HTMLCanvasElement.prototype, { getContext: () => null }));
  await page.goto("/hikes/wadi-shawka-dam-loop");
  await expect(page.getByText("This browser can’t show the 3D map.")).toBeVisible();
  await moveSlider(page, "0", /^6:45 am/);

  await page.goto("/");
  await expect(page.getByText("This browser can’t show the 3D maps.")).toBeVisible();
  await page.locator("main > section").first().getByRole("link", { name: "Hatta ridge loop" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Hatta ridge loop" })).toBeVisible();
});

test("a hike without photos or a map still has a full page", async ({ page, publishTrip }) => {
  const trip = await publishTrip({ title: "Plain check", departures: [{ date: daysFromNow(9) }] });
  await page.goto(`/hikes/${trip.slug}`);
  await expect(page.getByRole("heading", { name: trip.title })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: /^(A guide|First aid)$/ })).toHaveCount(2);
  await moveSlider(page, "100", /, 2 km, 300 m high$/);
  await expect(page.getByRole("img", { name: /^3D map/ })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Photos" })).toHaveCount(0);
});

test("booking counts the places and the price, and books nothing", async ({ page }) => {
  await page.goto("/hikes/hidden-oasis-loop");
  const more = page.getByRole("button", { name: "One more place" });
  for (let place = 1; place < 4; place++) await more.click();
  // Four places are left.
  await expect(more).toBeDisabled();
  await page.getByRole("button", { name: "Book for AED 1,000" }).click();
  const message = page.getByRole("dialog", { name: "Nothing was booked" });
  await expect(message).toContainText("AED 1,000");
  await page.keyboard.press("Escape");
  await expect(message).toBeHidden();
  await expect(page.getByRole("button", { name: "Book for AED 1,000" })).toBeFocused();
});

test("the packing list and the hiker are remembered", async ({ page }) => {
  await page.goto("/hikes/hidden-oasis-loop");
  await page.getByRole("button", { name: "A hat" }).click();
  await expect(page.getByText("1 of 4 packed")).toBeVisible();
  const greenHat = page.getByRole("group", { name: "Hat" }).getByRole("button", { name: "green" });
  await greenHat.click();
  await page.reload();
  await expect(page.getByText("1 of 4 packed")).toBeVisible();
  await expect(greenHat).toHaveAttribute("aria-pressed", "true");
});

test("a photo opens larger", async ({ page }) => {
  await page.goto("/hikes/hatta-ridge-loop");
  const name = "The valley and mountains in Hatta";
  await page.getByRole("button", { name }).click();
  const large = page.getByRole("dialog", { name: "Photo" });
  await expect(large.getByRole("img")).toBeVisible();
  await large.getByRole("button", { name: "Close" }).click();
  await expect(large).toBeHidden();
});

test.describe("on a first visit", () => {
  test.use({ demoSeen: false });

  test("the website says once that it is a demo", async ({ page }) => {
    await page.goto("/hikes/hatta-ridge-loop");
    const message = page.getByRole("dialog", { name: "This is a demo site" });
    await expect(message).toBeVisible();
    await message.getByRole("button", { name: "See the hikes" }).click();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(message).toBeHidden();
    // The strip on every page opens it again.
    await page.getByRole("button", { name: /^Demo site/ }).click();
    await expect(message).toBeVisible();
  });
});

test("every photo is credited", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Photo and map credits" }).click();
  await expect(page.getByRole("heading", { name: "Credits" })).toBeVisible();
  const credits = page.getByRole("main").getByRole("listitem");
  // The sample content has 12 different photos.
  await expect(credits).toHaveCount(12);
  await expect(credits.filter({ has: page.locator("a[href^='https://']") })).toHaveCount(12);
});

test("no page scrolls sideways on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/", "/hikes/wadi-shawka-dam-loop", "/hikes/al-rabi-hill", "/credits"]) {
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
  const headings = page.locator("main > section + section").getByRole("heading", { level: 2 });
  await page.goto("/");
  await expect(headings).toHaveText(["Next hikes", "Compare the climbs", "Guides"]);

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
  await expect(page.getByRole("main").getByRole("heading").first()).toHaveText("Hike in the UAE mountains");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveText(["Hikes"]);
});
