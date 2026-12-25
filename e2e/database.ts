import { config } from "dotenv";

const NAME = "cookbook_e2e";

/** The end-to-end tests drop and rebuild their database, so anything but `cookbook_e2e` on localhost is refused. */
export function assertE2eDatabase(url: string) {
  const { hostname, pathname, searchParams } = new URL(url);
  // Postgres lets a `host` parameter overrule the address.
  if (hostname !== "localhost" || searchParams.has("host") || pathname !== `/${NAME}`) {
    throw new Error(`End-to-end tests only touch ${NAME} on localhost, not ${pathname.slice(1)} on ${hostname}.`);
  }
}

/** The local server and login that DATABASE_URL names, but the tests' own database. */
export function e2eDatabaseUrl(databaseUrl: string) {
  const url = new URL(databaseUrl);
  url.pathname = `/${NAME}`;
  url.search = "";
  assertE2eDatabase(url.href);
  return url.href;
}

export function localDatabaseUrl() {
  const env = { ...process.env } as Record<string, string>;
  config({ path: [".env.local", ".env"], quiet: true, override: false, processEnv: env });
  if (!env.DATABASE_URL) throw new Error("Set DATABASE_URL in .env.local first.");
  return env.DATABASE_URL;
}

export async function dropE2eDatabase(url: string) {
  assertE2eDatabase(url);
  // Loaded here, because importing it reads .env into the environment.
  const { PrismaClient } = await import("@prisma/client");
  const server = new URL(url);
  server.pathname = "/postgres";
  const prisma = new PrismaClient({ datasourceUrl: server.href });
  await prisma.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${NAME} WITH (FORCE)`);
  await prisma.$disconnect();
}
