import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop-chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "desktop-firefox",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"] },
    },
  ],
  webServer: {
    command: "npm start",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      BROWSER: "none",
      CI: "true",
      REACT_APP_USE_FIREBASE_EMULATORS: "true",
      REACT_APP_FIREBASE_API_KEY: "demo-api-key",
      REACT_APP_FIREBASE_AUTH_DOMAIN: "demo-eventora-test.firebaseapp.com",
      REACT_APP_FIREBASE_DATABASE_URL: "http://127.0.0.1:9000?ns=demo-eventora-test",
      REACT_APP_FIREBASE_PROJECT_ID: "demo-eventora-test",
      REACT_APP_FIREBASE_STORAGE_BUCKET: "demo-eventora-test.appspot.com",
      REACT_APP_FIREBASE_MESSAGING_SENDER_ID: "000000000000",
      REACT_APP_FIREBASE_APP_ID: "1:000000000000:web:demo",
    },
  },
});
