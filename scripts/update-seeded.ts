import { config } from "dotenv";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { SEED_RECIPES } from "../src/lib/recipe/seed-recipes";
import type { StepTimer } from "../src/lib/recipe/types";

config({ path: [".env.local", ".env"], quiet: true, override: false });

const { values } = parseArgs({
  options: {
    /** Write the changes. Without it they are only printed. */
    yes: { type: "boolean", default: false },
  },
});

const url = URL.parse(process.env.DATABASE_URL ?? "");
// Postgres lets a `host` parameter overrule the address.
if (!url || !["localhost", "127.0.0.1"].includes(url.hostname) || url.searchParams.has("host")) {
  console.error("Refusing to run: DATABASE_URL must point at localhost or 127.0.0.1.");
  process.exit(1);
}

const describe = (timers: StepTimer[]) => timers.map((t) => `${t.label} ${t.seconds}s ${t.mode}`).join(", ") || "none";

async function main() {
  const { prisma } = await import("../src/lib/db/client");
  const { recipeInclude, toStoredRecipe } = await import("../src/lib/db/mapping");
  let titles = 0;
  let timerLists = 0;
  let skipped = 0;

  for (const seed of SEED_RECIPES) {
    const rows = await prisma.recipe.findMany({
      where: { title: seed.title, userId: null, isPublic: true },
      include: recipeInclude(null),
    });
    if (!rows.length) console.log(`${seed.title}: no public recipe without an owner, skipped`);

    for (const row of rows) {
      const saved = toStoredRecipe(row).steps;
      const lines: string[] = [];
      const writes = [];
      for (let i = 0; i < Math.max(saved.length, seed.steps.length); i++) {
        const from = saved[i];
        const to = seed.steps[i];
        if (from?.text !== to?.text) {
          skipped += 1;
          lines.push(`  ${i + 1}. skipped, the text differs: "${from?.text ?? "no such step"}"`);
          continue;
        }
        const stepId = row.steps[i].id;
        if (from.title !== to.title) {
          titles += 1;
          lines.push(`  ${i + 1}. title: ${from.title ?? "none"} -> ${to.title}`);
          writes.push(prisma.recipeStep.update({ where: { id: stepId }, data: { title: to.title } }));
        }
        if (!isDeepStrictEqual(from.timers, to.timers)) {
          timerLists += 1;
          lines.push(`  ${i + 1}. timers: ${describe(from.timers)} -> ${describe(to.timers)}`);
          writes.push(
            prisma.stepTimer.deleteMany({ where: { stepId } }),
            prisma.stepTimer.createMany({ data: to.timers.map((timer, position) => ({ stepId, position, ...timer })) }),
          );
        }
      }
      console.log([`${seed.title}${lines.length ? "" : ": nothing to change"}`, ...lines].join("\n"));
      if (values.yes && writes.length) await prisma.$transaction(writes);
    }
  }

  console.log(`${values.yes ? "Changed" : "Would change"} ${titles} titles and the timers of ${timerLists} steps. Skipped ${skipped} steps.`);
  if (!values.yes && titles + timerLists) console.log("Nothing was written. Add --yes to write.");
  await prisma.$disconnect();
}

main();
