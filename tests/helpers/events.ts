import type { Page } from "@playwright/test";
import type { FirebaseEmulator } from "../support/firebase-emulator";
import { seedTestEvents } from "../support/firebase-emulator";

export async function seedEvents(emulator: FirebaseEmulator): Promise<string[]> {
  return seedTestEvents(emulator.db);
}

export async function openEventDetails(
  page: Page,
  eventName: string
): Promise<void> {
  const card = page.locator(".breed-card").filter({ hasText: eventName });
  await card.getByRole("button", { name: "View Detail" }).click();
}
