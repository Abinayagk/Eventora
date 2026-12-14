import { test, expect, TEST_USER } from "./fixtures/test-fixtures";

test("TC-01: Playwright browser launches and application server responds", async ({
  page,
  browser,
}) => {
  expect(browser.version()).toBeTruthy();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Eventora" })).toBeVisible();
});

test("TC-02: application startup renders the landing page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Celebrating Life, One Event at a Time")).toBeVisible();
  await expect(page.getByRole("button", { name: "Explore Events" })).toBeVisible();
});

test("TC-03: landing navigation opens login and signup pages", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Login" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await page.getByRole("link", { name: "Sign Up" }).click();
  await expect(page).toHaveURL(/\/signup$/);
});

test("TC-04: signup rejects missing required fields", async ({ page }) => {
  await page.goto("/signup");
  await page
    .locator(".regis-section")
    .getByRole("button", { name: "Sign Up", exact: true })
    .click();
  await expect(page.getByText("Please fill all fields.")).toBeVisible();
});

test("TC-05: signup rejects mismatched and weak passwords", async ({ page }) => {
  await page.goto("/signup");
  await page.getByPlaceholder("Full Name").fill("Test User");
  await page.getByPlaceholder("Email").fill("mismatch@example.test");
  await page.getByPlaceholder("Password", { exact: true }).fill("Strong!Pass1");
  await page.getByPlaceholder("Confirm Password").fill("Different!Pass1");
  const signupButton = page
    .locator(".regis-section")
    .getByRole("button", { name: "Sign Up", exact: true });
  await signupButton.click();
  await expect(page.getByText("Passwords do not match.")).toBeVisible();

  await page.getByPlaceholder("Password", { exact: true }).fill("weakpass");
  await page.getByPlaceholder("Confirm Password").fill("weakpass");
  await signupButton.click();
  await expect(
    page.getByText("Password must be at least 8 characters and include a special character.")
  ).toBeVisible();
});

test("TC-06: signup registers a user in the Auth emulator", async ({ page }) => {
  await page.goto("/signup");
  await page.getByPlaceholder("Full Name").fill("New Test User");
  await page.getByPlaceholder("Email").fill("new-user@example.test");
  await page.getByPlaceholder("Password", { exact: true }).fill("Strong!Pass1");
  await page.getByPlaceholder("Confirm Password").fill("Strong!Pass1");
  await page
    .locator(".regis-section")
    .getByRole("button", { name: "Sign Up", exact: true })
    .click();
  await expect(page).toHaveURL(/\/Event$/);
});

test("TC-07: invalid password shows a login error", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(TEST_USER.email);
  await page.getByPlaceholder("Password").fill("Wrong!Pass1");
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await expect(page.getByText("Incorrect password. Please enter a valid password.")).toBeVisible();
});

test("TC-08: valid login and logout complete successfully", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(TEST_USER.email);
  await page.getByPlaceholder("Password").fill(TEST_USER.password);
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await expect(page).toHaveURL(/\/event$/);
  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page).toHaveURL("/");
});

test("TC-09: signup Google button remains a local placeholder", async ({ page }) => {
  await page.goto("/signup");
  await page.getByRole("button", { name: "Login with Google" }).click();
  await expect(page).toHaveURL(/\/signup$/);
  await expect(page.getByRole("heading", { name: "Sign Up" })).toBeVisible();
});
