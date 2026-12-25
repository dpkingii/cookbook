import { execSync } from "node:child_process";
import { dropE2eDatabase } from "./database";

async function main() {
  await dropE2eDatabase(process.env.DATABASE_URL ?? "");
  // `migrate deploy` creates the database when it is missing.
  for (const command of ["migrate deploy", "db seed"]) execSync(`npx prisma ${command}`, { stdio: ["ignore", "ignore", "inherit"] });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
