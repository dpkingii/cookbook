import { config } from "dotenv";
import { PrismaClient } from "@prisma/client";

// Importing @prisma/client has already loaded .env, so .env.local must override it.
config({ path: ".env.local", override: true, quiet: true });

export default async function teardown() {
  const host = new URL(process.env.DATABASE_URL ?? "postgresql://unset").hostname;
  if (host !== "localhost" && host !== "127.0.0.1") return;
  const prisma = new PrismaClient();
  const member = { email: { startsWith: "e2e-", endsWith: "@example.com" } };
  await prisma.recipe.deleteMany({ where: { user: member } });
  await prisma.user.deleteMany({ where: { OR: [member, { isAnonymous: true }] } });
  await prisma.$disconnect();
}
