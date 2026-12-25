import { config } from "dotenv";
import { parseArgs } from "node:util";
import { z } from "zod";
import { applyAnnotations } from "../src/lib/import/annotate";
import { requestClaude, TIMER_RULE, TimerSchema, TITLE_RULE } from "../src/lib/import/llm";

config({ path: [".env.local", ".env"], quiet: true, override: false });

const USAGE = "npx tsx scripts/add-titles.ts --owner <email> [--yes]";

const { values } = parseArgs({
  options: {
    owner: { type: "string" },
    /** Send the steps to Haiku and save the answers. Costs money. */
    yes: { type: "boolean", default: false },
  },
});

function die(message: string): never {
  console.error(message);
  process.exit(1);
}

if (!values.owner) die(`Usage: ${USAGE}`);
const host = URL.parse(process.env.DATABASE_URL ?? "")?.hostname;
if (host !== "localhost" && host !== "127.0.0.1") die("Refusing to run: DATABASE_URL must point at localhost or 127.0.0.1.");
if (values.yes && !process.env.ANTHROPIC_API_KEY) die("ANTHROPIC_API_KEY is not set.");

const AnnotationsSchema = z.object({ steps: z.array(z.object({ title: z.string(), timers: z.array(TimerSchema) })) });

const SYSTEM = `You add a title and timers to the steps of a recipe in a cooking app. You are given the steps, numbered. Return one entry for each step, in the same order.

${TITLE_RULE}
${TIMER_RULE}`;

async function main() {
  const { prisma } = await import("../src/lib/db/client");
  const { recipeInclude, toStoredRecipe } = await import("../src/lib/db/mapping");
  const owner = await prisma.user.findUnique({ where: { email: values.owner }, select: { id: true } });
  if (!owner) die(`No user with email ${values.owner}.`);
  const rows = await prisma.recipe.findMany({
    where: { userId: owner.id, steps: { some: {}, every: { title: null } } },
    include: recipeInclude(owner.id),
    orderBy: { createdAt: "asc" },
  });

  let updated = 0;
  let rejected = 0;

  // Only the title and timer rows are written: saving the whole recipe would replace its steps and ingredients.
  const save = async (row: (typeof rows)[number]) => {
    const recipe = toStoredRecipe(row);
    const prompt = recipe.steps.map((s, i) => `${i + 1}. ${s.text}`).join("\n");
    const answer = await requestClaude(prompt, recipe.title, "haiku", AnnotationsSchema, SYSTEM);
    const annotated = applyAnnotations(recipe, answer);
    const writes = annotated.steps.flatMap((step, i) => {
      const id = row.steps[i].id;
      if (!step.title) {
        rejected += 1;
        console.log(`rejected title "${answer.steps[i].title}" (${recipe.title}, step ${i + 1})`);
      }
      return [
        ...(step.title ? [prisma.recipeStep.update({ where: { id }, data: { title: step.title } })] : []),
        ...(step.timers === recipe.steps[i].timers
          ? []
          : [
              prisma.stepTimer.deleteMany({ where: { stepId: id } }),
              prisma.stepTimer.createMany({ data: step.timers.map((timer, position) => ({ stepId: id, position, ...timer })) }),
            ]),
      ];
    });
    if (!writes.length) return;
    await prisma.$transaction(writes);
    updated += 1;
  };

  console.log(`${rows.length} recipes have no step titles.`);
  if (!values.yes) console.log("Nothing was sent. Add --yes to send their step text to Haiku.");
  else {
    let failed = 0;
    for (let i = 0; i < rows.length; i += 4) {
      const batch = rows.slice(i, i + 4);
      await Promise.all(
        batch.map((row) =>
          save(row).catch((error) => {
            failed += 1;
            console.error(`failed "${row.title}": ${error instanceof Error ? error.message : error}`);
          }),
        ),
      );
      if (i === 0 && failed === batch.length) {
        console.error("Every recipe in the first batch failed, so the rest were not sent.");
        break;
      }
    }
    console.log(`Updated ${updated}, failed ${failed}, rejected ${rejected} titles.`);
    if (failed) process.exitCode = 1;
  }
  await prisma.$disconnect();
}

main();
