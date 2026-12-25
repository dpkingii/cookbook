import { config } from "dotenv";

// .env.local wins over .env, as it does in Next.js, but never over a variable that is already set, even with DOTENV_OVERRIDE on.
config({ path: [".env.local", ".env"], quiet: true, override: false });
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env["DATABASE_URL"]!,
  },
});
