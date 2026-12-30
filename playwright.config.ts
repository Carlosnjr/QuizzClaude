import { defineConfig, devices } from "@playwright/test";

process.loadEnvFile(".env.local");

const port = 3100;

/** Exige `npm run build` antes: os testes usam a versão de produção. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 2,
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-360", use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 740 }, hasTouch: true } },
  ],
  webServer: {
    command: `npm run start -- --port ${port}`,
    url: `http://localhost:${port}/pt`,
    reuseExistingServer: false,
  },
});
