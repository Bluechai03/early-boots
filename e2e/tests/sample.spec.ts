import { daysFromNow, expect, test } from "./strapi";

test("the Shawka story works by direct link without Strapi", async ({ page }) => {
  const hike = "/hikes/wadi-shawka-dam-loop";
  await page.goto(hike + "/story");
  await expect(page.getByText(/You’re the guide/)).toBeVisible();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  await page.getByRole("link", { name: "Back to the hike" }).click();
  await expect(page).toHaveURL(hike);
  await expect(page.locator('a[href$="/story"]')).toHaveCount(0);
  await page.goto("/hikes/hidden-oasis-loop/story");
  await expect(page.getByRole("heading", { name: /find that page/ })).toBeVisible();
});

test("without Strapi, the website shows the sample hikes on coming dates", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator("#hikes").getByRole("link");
  await expect(cards).toHaveCount(4);
  // The first sample hike is always on the next Saturday.
  const nextDates = [1, 2, 3, 4, 5, 6, 7].map((days) => Number(daysFromNow(days).slice(-2)));
  const day = Number((await cards.first().innerText()).match(/Saturday (\d+)/)?.[1]);
  expect(nextDates).toContain(day);

  const drawing = page.locator("#guides").getByRole("img", { name: /^A drawing of Joel/ });
  await drawing.scrollIntoViewIfNeeded();
  await expect.poll(() => drawing.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);

  await page.goto("/hikes/hidden-oasis-loop");
  await expect(page.getByRole("button", { name: "Book for AED 250" })).toBeVisible();
  const photo = page.getByRole("button", { name: "The rocky sides of Wadi Jib" });
  await photo.click();
  const large = page.getByRole("dialog", { name: "Photo" }).getByRole("img");
  await expect.poll(() => large.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Close" }).click();

  await page.goto("/credits");
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(12);
});

test("without Strapi, preview and refresh stay closed", async ({ request }) => {
  expect((await request.get("/api/preview?path=/&secret=undefined", { maxRedirects: 0 })).status()).toBe(401);
  expect((await request.post("/api/revalidate", { headers: { Authorization: "Bearer undefined" } })).status()).toBe(401);
});
