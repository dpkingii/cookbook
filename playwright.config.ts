import { defineConfig } from "@playwright/test";
import { e2eDatabaseUrl, localDatabaseUrl } from "./e2e/database";

const PORT = 3199;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.spec.ts",
  globalTeardown: "./e2e/teardown.ts",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    // The installed Chrome, so no browser download is needed.
    channel: "chrome",
    viewport: { width: 412, height: 839 },
    trace: "retain-on-failure",
  },
  webServer: {
    // The tests' own database is rebuilt while the app builds.
    command: `npx tsx e2e/setup.ts & setup=$!; npm run build && wait $setup && exec npx next start -p ${PORT}`,
    url: baseURL,
    env: {
      DATABASE_URL: e2eDatabaseUrl(localDatabaseUrl()),
      BETTER_AUTH_URL: baseURL,
      // Blank keys, so no test can make a paid call: imports use the rule-based parser.
      ANTHROPIC_API_KEY: "",
      GEMINI_API_KEY: "",
    },
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
