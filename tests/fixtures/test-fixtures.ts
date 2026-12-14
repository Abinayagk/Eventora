import { test as base, expect } from "@playwright/test";
import {
  closeFirebaseEmulatorApp,
  connectToFirebaseEmulators,
  createEmulatorUser,
  resetFirebaseEmulators,
  seedTestEvents,
} from "../support/firebase-emulator";
import { mockExternalServices, type ServiceMockOptions } from "../helpers/external-services";

export const TEST_USER = {
  email: "eventora-test@example.test",
  password: "TestPass!234",
};

export const ADMIN_USER = {
  email: "admin@example.com",
  password: "AdminPass!234",
};

type TestFixtures = {
  firebaseData: { eventIds: string[] };
  serviceMocks: ServiceMockOptions;
};

export const test = base.extend<TestFixtures>({
  firebaseData: [
    async ({}, use) => {
      await resetFirebaseEmulators();
      const emulator = await connectToFirebaseEmulators();
      try {
        await createEmulatorUser(emulator.auth, TEST_USER.email, TEST_USER.password);
        await createEmulatorUser(emulator.auth, ADMIN_USER.email, ADMIN_USER.password);
        const eventIds = await seedTestEvents(emulator.db);
        await use({ eventIds });
      } finally {
        await closeFirebaseEmulatorApp(emulator.app);
      }
    },
    { auto: true },
  ],
  serviceMocks: [{}, { option: true }],
  page: async ({ page, serviceMocks }, use) => {
    await mockExternalServices(page, serviceMocks);
    await use(page);
  },
});

export { expect };
