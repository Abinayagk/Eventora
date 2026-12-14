import type { Page } from "@playwright/test";

export async function signInAs(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill(password);
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await page.waitForURL(/\/event$/i);
}

export async function signUpAs(
  page: Page,
  fullName: string,
  email: string,
  password: string
): Promise<void> {
  await page.goto("/signup");
  await page.getByPlaceholder("Full Name").fill(fullName);
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password", { exact: true }).fill(password);
  await page.getByPlaceholder("Confirm Password").fill(password);
  await page.getByRole("button", { name: "Sign Up", exact: true }).click();
  await page.waitForURL(/\/event$/i);
}
