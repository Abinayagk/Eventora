import { test, expect } from "./fixtures/test-fixtures";

test("TC-10: event listing shows future events and hides past or deleted events", async ({
  page,
}) => {
  await page.goto("/event");
  await expect(page.getByRole("heading", { name: "Playwright Art Expo" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Playwright Free Concert" })).toBeVisible();
  await expect(page.getByText("Playwright Past Event")).toHaveCount(0);
  await expect(page.getByText("Playwright Deleted Event")).toHaveCount(0);
});

test("TC-11: event search matches event names", async ({ page }) => {
  await page.goto("/event");
  await page.getByPlaceholder("Search events...").fill("Art Expo");
  await expect(page.getByRole("heading", { name: "Playwright Art Expo" })).toBeVisible();
  await expect(page.getByText("Playwright Free Concert")).toHaveCount(0);
});

test("TC-12: category selection filters events", async ({ page }) => {
  await page.goto("/event");
  await page.getByRole("button", { name: "Live Concert", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Playwright Free Concert" })).toBeVisible();
  await expect(page.getByText("Playwright Art Expo")).toHaveCount(0);
});

test("TC-13: search and category filters combine", async ({ page }) => {
  await page.goto("/event");
  await page.getByPlaceholder("Search events...").fill("Playwright");
  await page.getByRole("button", { name: "Art & Craft Expo", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Playwright Art Expo" })).toBeVisible();
  await expect(page.getByText("Playwright Free Concert")).toHaveCount(0);
});

test("TC-14: event details modal displays the selected event and closes", async ({ page }) => {
  await page.goto("/event");
  const eventCard = page.locator(".breed-card").filter({ hasText: "Playwright Art Expo" });
  await eventCard.getByRole("button", { name: "View Detail" }).click();
  await expect(
    page.getByRole("heading", { name: "Playwright Art Expo" }).last()
  ).toBeVisible();
  await page.getByRole("button", { name: "×" }).click();
  await expect(page.getByRole("button", { name: "Book Now" })).toHaveCount(0);
});
