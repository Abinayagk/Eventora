import { test, expect, ADMIN_USER, TEST_USER } from "./fixtures/test-fixtures";
import { signInAs } from "./helpers/auth";

const firestoreDocuments =
  "http://127.0.0.1:8081/v1/projects/demo-eventora-test/databases/(default)/documents";

async function getEvent(eventId: string) {
  const response = await fetch(`${firestoreDocuments}/events/${eventId}`);
  if (!response.ok) {
    throw new Error(`Could not read test event (${response.status}).`);
  }
  return response.json();
}

async function getBookings() {
  const response = await fetch(`${firestoreDocuments}/bookings`);
  if (!response.ok) {
    throw new Error(`Could not read test bookings (${response.status}).`);
  }
  return response.json();
}

test("TC-15: non-admin users are redirected from admin routes", async ({ page }) => {
  await signInAs(page, TEST_USER.email, TEST_USER.password);
  await page.goto("/admin");
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Add New Event" })).toHaveCount(0);
});

test("TC-16: admin can access event management", async ({ page }) => {
  await signInAs(page, ADMIN_USER.email, ADMIN_USER.password);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Add New Event" }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Event List" })).toBeVisible();
});

test("TC-17: admin creates an event with a mocked image upload", async ({
  page,
}) => {
  await signInAs(page, ADMIN_USER.email, ADMIN_USER.password);
  await page.goto("/admin");
  const form = page.locator(".add-event-form").first();
  await form.locator('[name="name"]').fill("Playwright Created Event");
  await form.locator('[name="type"]').fill("Seminar");
  await form.locator('[name="location"]').fill("Test Venue");
  await form.locator('[name="date"]').fill("2099-09-10");
  await form.locator('[name="seats"]').fill("20");
  await form.locator('[name="price"]').fill("100");
  await form.locator('[name="offerPrice"]').fill("80");
  await form.locator('[name="description"]').fill("Created only in the emulator.");
  await form.locator('[name="image"]').setInputFiles({
    name: "test-image.png",
    mimeType: "image/png",
    buffer: Buffer.from("playwright-test-image"),
  });

  const dialog = page.waitForEvent("dialog");
  await form.getByRole("button", { name: "Add Event" }).click();
  const alert = await dialog;
  expect(alert.message()).toBe("Event added successfully!");
  await alert.accept();

  await page.goto("/event");
  await expect(
    page
      .locator(".breed-card")
      .filter({ hasText: "Playwright Created Event" })
      .getByRole("heading", { name: "Playwright Created Event" })
  ).toBeVisible();
});

test("TC-18: event creation blocks missing required fields", async ({ page }) => {
  await signInAs(page, ADMIN_USER.email, ADMIN_USER.password);
  await page.goto("/admin");
  const form = page.locator(".add-event-form").first();
  await expect(form.locator('[name="name"]')).toHaveAttribute("required", "");
  await expect(form.locator('[name="date"]')).toHaveAttribute("required", "");
  await expect(form.locator('[name="image"]')).toHaveAttribute("required", "");
  await expect
    .poll(() => form.evaluate((element: HTMLFormElement) => element.checkValidity()))
    .toBe(false);
});

test("TC-19: cancelling event deletion preserves the emulator event", async ({
  page,
  firebaseData,
}) => {
  await signInAs(page, ADMIN_USER.email, ADMIN_USER.password);
  await page.goto("/admin");
  const eventCard = page.locator(".event-card").filter({ hasText: "Playwright Art Expo" });
  page.once("dialog", async (dialog) => {
    expect(dialog.type()).toBe("confirm");
    await dialog.dismiss();
  });
  await eventCard.getByRole("button", { name: "Delete" }).click();
  await expect(eventCard).toBeVisible();

  const eventResponse = await getEvent(firebaseData.eventIds[0]);
  expect(eventResponse.fields.name.stringValue).toBe("Playwright Art Expo");
});

test("TC-20: confirming event deletion removes only the emulator event", async ({
  page,
  firebaseData,
}) => {
  await signInAs(page, ADMIN_USER.email, ADMIN_USER.password);
  await page.goto("/admin");
  const eventCard = page.locator(".event-card").filter({ hasText: "Playwright Art Expo" });
  const dialogMessages: string[] = [];
  page.on("dialog", async (dialog) => {
    dialogMessages.push(dialog.message());
    await dialog.accept();
  });
  await eventCard.getByRole("button", { name: "Delete" }).click();
  await expect.poll(() => dialogMessages).toEqual([
    "Are you sure you want to delete this event?",
    "Event deleted successfully!",
  ]);
  await expect(page.locator(".event-card").filter({ hasText: "Playwright Art Expo" })).toHaveCount(0);

  const response = await fetch(`${firestoreDocuments}/events/${firebaseData.eventIds[0]}`);
  expect(response.status).toBe(404);
});

test("TC-21: free booking records the booking and increments emulator seats", async ({
  page,
  firebaseData,
}) => {
  await page.goto(`/book/${firebaseData.eventIds[1]}`);
  await page.getByPlaceholder("Enter your email").fill(TEST_USER.email);
  await page.locator('input[type="number"]').fill("2");

  const dialog = page.waitForEvent("dialog");
  await page.getByRole("button", { name: "Confirm Booking" }).click();
  const alert = await dialog;
  expect(alert.message()).toBe("Booking Successful!");
  await alert.accept();

  await expect(page).toHaveURL(/\/event$/);
  const event = await getEvent(firebaseData.eventIds[1]);
  expect(event.fields.bookedSeats.integerValue).toBe("2");
  const bookings = await getBookings();
  expect(
    bookings.documents.some(
      (booking: { fields: { paymentId: { stringValue: string } } }) =>
        booking.fields.paymentId.stringValue === "FREE_EVENT"
    )
  ).toBe(true);
});

test("TC-22: booking rejects quantities outside available seats", async ({
  page,
  firebaseData,
}) => {
  await page.goto(`/book/${firebaseData.eventIds[1]}`);
  await page.getByPlaceholder("Enter your email").fill(TEST_USER.email);
  const quantity = page.locator('input[type="number"]');
  const invalidQuantityAlerts: string[] = [];
  page.on("dialog", async (dialog) => {
    invalidQuantityAlerts.push(dialog.message());
    await dialog.accept();
  });

  for (const invalidQuantity of ["0", "26", "-1"]) {
    await quantity.fill(invalidQuantity);
    await page.getByRole("button", { name: "Confirm Booking" }).click();
  }
  expect(invalidQuantityAlerts).toEqual([
    "Invalid seat quantity",
    "Invalid seat quantity",
    "Invalid seat quantity",
  ]);

  const event = await getEvent(firebaseData.eventIds[1]);
  expect(event.fields.bookedSeats.integerValue).toBe("0");
});

test("TC-23: paid booking uses mocked checkout and verification only", async ({
  page,
  firebaseData,
}) => {
  const createOrderRequest = page.waitForRequest(
    (request) => request.url() === "http://localhost:5000/api/create-order"
  );
  const verifyRequest = page.waitForRequest(
    (request) => request.url() === "http://localhost:5000/api/verify-payment"
  );
  await page.goto(`/book/${firebaseData.eventIds[0]}`);
  await page.getByPlaceholder("Enter your email").fill(TEST_USER.email);
  await page.locator('input[type="number"]').fill("2");

  const dialog = page.waitForEvent("dialog");
  await page.getByRole("button", { name: "Pay & Book" }).click();
  const alert = await dialog;
  expect(alert.message()).toBe("Booking Successful!");
  await alert.accept();
  await Promise.all([createOrderRequest, verifyRequest]);

  const event = await getEvent(firebaseData.eventIds[0]);
  expect(event.fields.bookedSeats.integerValue).toBe("2");
  const bookings = await getBookings();
  expect(
    bookings.documents.some(
      (booking: { fields: { paymentId: { stringValue: string } } }) =>
        booking.fields.paymentId.stringValue === "payment_test_only"
    )
  ).toBe(true);
});

test("TC-24: failed payment verification creates no booking or seat change", async ({
  page,
  firebaseData,
}) => {
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "127.0.0.1" || url.hostname === "localhost" || url.hostname === "example.test") {
      await route.continue();
    } else {
      await route.abort("blockedbyclient");
    }
  });
  await page.route("http://localhost:5000/api/create-order", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "order_test_only", amount: 35000, currency: "INR" }),
    });
  });
  await page.route("http://localhost:5000/api/verify-payment", async (route) => {
    await route.fulfill({
      status: 400,
      contentType: "application/json",
      body: JSON.stringify({ success: false, message: "Signature verification failed" }),
    });
  });
  await page.addInitScript(() => {
    class MockRazorpay {
      options: { handler: (response: Record<string, string>) => void };
      constructor(options: { handler: (response: Record<string, string>) => void }) {
        this.options = options;
      }
      open() {
        this.options.handler({
          razorpay_order_id: "order_test_only",
          razorpay_payment_id: "payment_test_only",
          razorpay_signature: "mock-invalid-signature",
        });
      }
    }
    Object.assign(window, { Razorpay: MockRazorpay });
  });
  await page.route("https://checkout.razorpay.com/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: "/* local payment test double */",
    });
  });

  await page.goto(`/book/${firebaseData.eventIds[0]}`);
  await page.getByPlaceholder("Enter your email").fill(TEST_USER.email);
  const dialog = page.waitForEvent("dialog");
  await page.getByRole("button", { name: "Pay & Book" }).click();
  const alert = await dialog;
  expect(alert.message()).toBe("Payment verification failed");
  await alert.accept();

  const event = await getEvent(firebaseData.eventIds[0]);
  expect(event.fields.bookedSeats.integerValue).toBe("0");
  expect(await getBookings()).toEqual({});
});

test.describe("TC-25: support form handles EmailJS failure", () => {
  test.use({ serviceMocks: { emailjsFails: true } });

  test("shows a clear failure message without calling EmailJS externally", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Support" }).click();
    await page.getByPlaceholder("Your Name").fill("Test Visitor");
    await page.getByPlaceholder("Your Email").fill("visitor@example.test");
    await page.getByPlaceholder("Your Message").fill("Test-only support request");

    const alertHandled = new Promise<string>((resolve, reject) => {
      page.once("dialog", async (dialog) => {
        try {
          const message = dialog.message();
          await dialog.accept();
          resolve(message);
        } catch (error) {
          reject(error);
        }
      });
    });
    await page.getByRole("button", { name: "Send Message" }).click();
    expect(await alertHandled).toContain("Message failed to send");
    await expect(page.getByRole("heading", { name: "Support & Contact Us" })).toBeVisible();
  });
});
