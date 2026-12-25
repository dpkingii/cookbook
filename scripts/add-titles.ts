import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { config } from "dotenv";
import { parseArgs } from "node:util";
import { z } from "zod";
import { applyAnnotations } from "../src/lib/import/annotate";
import { LLM_MODELS, TIMER_RULE, TimerSchema, TITLE_RULE } from "../src/lib/import/llm";
import type { StoredRecipe } from "../src/lib/db/mapping";

config({ path: [".env.local", ".env"], quiet: true });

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

const AnnotationsSchema = z.object({ steps: z.array(z.object({ title: z.string(), timers: z.array(TimerSchema) })) });

const SYSTEM = `You add a title and timers to the steps of a recipe in a cooking app. You are given the steps, numbered. Return one entry for each step, in the same order.

${TITLE_RULE}
${TIMER_RULE}`;

async function annotate(recipe: StoredRecipe): Promise<z.infer<typeof AnnotationsSchema>> {
  const response = await new Anthropic().beta.messages.parse({
    model: LLM_MODELS.haiku,
    max_tokens: 32000,
    output_config: { effort: "low", format: betaZodOutputFormat(AnnotationsSchema) },
    system: SYSTEM,
    messages: [{ role: "user", content: recipe.steps.map((s, i) => `${i + 1}. ${s.text}`).join("\n") }],
  }, { timeout: 120_000 });
  if (response.stop_reason === "refusal") throw new Error("Claude declined");
  if (!response.parsed_output) throw new Error(`the answer did not match the schema (${response.stop_reason})`);
  return response.parsed_output;
}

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

  // Only the title and timer rows are written: saving the whole recipe would replace its steps and ingredients.
  const save = async (row: (typeof rows)[number]) => {
    const recipe = toStoredRecipe(row);
    const annotated = applyAnnotations(recipe, await annotate(recipe));
    await prisma.$transaction(
      annotated.steps.flatMap((step, i) => {
        const id = row.steps[i].id;
        const timers = step.timers === recipe.steps[i].timers ? null : step.timers;
        return [
          prisma.recipeStep.update({ where: { id }, data: { title: step.title ?? null } }),
          ...(timers
            ? [
                prisma.stepTimer.deleteMany({ where: { stepId: id } }),
                prisma.stepTimer.createMany({ data: timers.map((timer, position) => ({ stepId: id, position, ...timer })) }),
              ]
            : []),
        ];
      }),
    );
  };

  console.log(`${rows.length} recipes have no step titles.`);
  if (!values.yes) console.log("Nothing was sent. Add --yes to send their step text to Haiku.");
  else {
    let failed = 0;
    for (let i = 0; i < rows.length; i += 4) {
      await Promise.all(
        rows.slice(i, i + 4).map((row) =>
          save(row).catch((error) => {
            failed += 1;
            console.error(`failed "${row.title}": ${error instanceof Error ? error.message : error}`);
          }),
        ),
      );
    }
    console.log(`Updated ${rows.length - failed}, failed ${failed}.`);
    if (failed) process.exitCode = 1;
  }
  await prisma.$disconnect();
}

main();
