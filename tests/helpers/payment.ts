import type { Page } from "@playwright/test";

export type PaymentOutcome = "success" | "invalid-signature";

export async function mockPaymentCheckout(
  page: Page,
  outcome: PaymentOutcome = "success"
): Promise<void> {
  await page.addInitScript((paymentOutcome) => {
    class MockRazorpay {
      private options: {
        handler: (response: Record<string, string>) => void;
      };

      constructor(options: {
        handler: (response: Record<string, string>) => void;
      }) {
        this.options = options;
      }

      open() {
        this.options.handler({
          razorpay_order_id: "order_test_only",
          razorpay_payment_id: "payment_test_only",
          razorpay_signature:
            paymentOutcome === "success" ? "mock-valid-signature" : "mock-invalid-signature",
        });
      }
    }

    Object.assign(window, { Razorpay: MockRazorpay });
  }, outcome);

  await page.route("https://checkout.razorpay.com/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: "/* Razorpay checkout is replaced by a local test double. */",
    });
  });
}
