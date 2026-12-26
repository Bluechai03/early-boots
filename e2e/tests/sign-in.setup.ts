import { expect, test } from "@playwright/test";

test("an editor signs in to Strapi", async ({ page }) => {
  await page.goto(`${process.env.STRAPI_URL}/admin/auth/login`);
  await page.locator('input[name="email"]').fill(process.env.EDITOR_EMAIL!);
  await page.locator('input[name="password"]').fill(process.env.EDITOR_PASSWORD!);
  await page.getByRole("checkbox", { name: "Remember me" }).check();
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).not.toHaveURL(/login/);
  await page.context().storageState({ path: ".auth/editor.json" });
});
