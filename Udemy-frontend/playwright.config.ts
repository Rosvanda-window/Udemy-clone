import { defineConfig } from "@playwright/test";

/**
 * End-to-end test of the demo flow. It starts its own Next.js server on port 3100 in mock mode,
 * so it needs no backend, no Keycloak, no Bakong and no Mux. Stop `npm run dev` first (two Next.js
 * servers cannot share one project folder), or point E2E_BASE_URL at a server that is already running
 * in mock mode with DEV_PAYMENT_SIMULATION=true.
 */
const externalUrl = process.env.E2E_BASE_URL;
const baseURL = externalUrl ?? "http://localhost:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: externalUrl
    ? undefined
    : {
        command: "npm run dev -- --port 3100",
        url: baseURL,
        reuseExistingServer: false,
        timeout: 180_000,
        env: {
          AUTH_MODE: "mock",
          USE_MOCKS: "true",
          DEV_PAYMENT_SIMULATION: "true",
          AUTH_SECRET: "e2e-only-secret-not-for-real-use",
          AUTH_URL: baseURL,
          AUTH_TRUST_HOST: "true",
        },
      },
});
