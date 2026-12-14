import type { Page } from "@playwright/test";
import { mockPaymentCheckout, type PaymentOutcome } from "./payment";

export type ServiceMockOptions = {
  paymentOutcome?: PaymentOutcome;
  emailjsFails?: boolean;
  cloudinaryFails?: boolean;
};

export async function mockExternalServices(
  page: Page,
  options: ServiceMockOptions = {}
): Promise<void> {
  const {
    paymentOutcome = "success",
    emailjsFails = false,
    cloudinaryFails = false,
  } = options;

  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (
      url.hostname === "127.0.0.1" ||
      url.hostname === "localhost" ||
      url.hostname === "example.test"
    ) {
      await route.continue();
      return;
    }

    await route.abort("blockedbyclient");
  });

  await page.route("https://api.cloudinary.com/**", async (route) => {
    if (cloudinaryFails) {
      await route.fulfill({ status: 500, body: "Mock Cloudinary failure" });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        secure_url: "https://example.test/mock-event-image.png",
      }),
    });
  });

  await page.route("https://api.emailjs.com/**", async (route) => {
    await route.fulfill({
      status: emailjsFails ? 500 : 200,
      contentType: "application/json",
      body: JSON.stringify(
        emailjsFails ? { error: "Mock EmailJS failure" } : { status: 200 }
      ),
    });
  });

  await page.route("http://localhost:5000/api/create-order", async (route) => {
    const payload = route.request().postDataJSON() as { amount?: number };
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: "order_test_only",
        amount: payload.amount ?? 0,
        currency: "INR",
      }),
    });
  });

  await page.route("http://localhost:5000/api/verify-payment", async (route) => {
    const valid = paymentOutcome === "success";
    await route.fulfill({
      status: valid ? 200 : 400,
      contentType: "application/json",
      body: JSON.stringify(
        valid
          ? { success: true }
          : { success: false, message: "Signature verification failed" }
      ),
    });
  });

  await mockPaymentCheckout(page, paymentOutcome);
}
