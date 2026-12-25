import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { MAX_TIMER_NAME, MAX_TIMER_SECONDS, takeSaved, TECHNIQUES, tooLong, VESSELS } from "@/lib/recipe/types";
import type { Recipe, StepTimer, TokenShape, Vessel } from "@/lib/recipe/types";

export type StoredRecipe = Recipe & {
  ownerId: string | null;
  isPublic: boolean;
  favorited: boolean;
  createdAt: Date;
};

export type RecipeInput = Omit<Recipe, "id"> & { isPublic?: boolean };

const TOKEN_SHAPES = [
  "round",
  "bulb",
  "leaf",
  "long",
  "strand",
  "cube",
  "liquid",
  "grain",
  "wedge",
] as const satisfies readonly TokenShape[];

const NO_USER = "00000000-0000-0000-0000-000000000000";

export const recipeInclude = (viewerId: string | null) =>
  ({
    cuisine: true,
    ingredients: { orderBy: { position: "asc" } },
    steps: { orderBy: { position: "asc" }, include: { ingredients: true, timers: { orderBy: { position: "asc" } } } },
    favoritedBy: { where: { userId: viewerId ?? NO_USER }, select: { id: true } },
  }) satisfies Prisma.RecipeInclude;

export type RecipeRow = Prisma.RecipeGetPayload<{ include: ReturnType<typeof recipeInclude> }>;

/** The version before step_timers still saves its timer in the step's own columns. */
function timersOf(step: RecipeRow["steps"][number]): StepTimer[] {
  if (step.timers.length > 0) return step.timers.map(({ seconds, mode, label }) => ({ seconds, mode, label }));
  if (step.timerSeconds === null || !step.timerMode) return [];
  return [{ seconds: step.timerSeconds, mode: step.timerMode, label: step.timerLabel ?? "" }];
}

export function toStoredRecipe(row: RecipeRow): StoredRecipe {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    cuisine: row.cuisine?.name ?? "Other",
    difficulty: row.difficulty,
    servings: row.servings,
    prepMinutes: row.prepMinutes,
    cookMinutes: row.cookMinutes,
    source: row.sourceName && row.sourceUrl ? { name: row.sourceName, url: row.sourceUrl } : undefined,
    ingredients: row.ingredients.map((ing) => ({
      id: ing.id,
      name: ing.name,
      quantity: ing.quantity,
      unit: ing.unit,
      note: ing.note ?? undefined,
      token: { shape: ing.tokenShape as TokenShape, color: ing.tokenColor },
    })),
    steps: row.steps.map((step) => ({
      title: step.title ?? undefined,
      text: step.text,
      technique: step.technique,
      heat: step.heat ?? undefined,
      timers: timersOf(step),
      cue: step.cue ?? undefined,
      uses: step.ingredients.map((use) => ({
        ingredientId: use.ingredientId,
        portion: use.portion === 1 ? undefined : use.portion,
        note: use.note ?? undefined,
      })),
      scene: step.vessel ? { vessel: step.vessel as Vessel, contents: step.contents } : undefined,
    })),
    ownerId: row.userId,
    isPublic: row.isPublic,
    favorited: row.favoritedBy.length > 0,
    createdAt: row.createdAt,
  };
}

const optionalText = z.string().optional();

const recipeInputSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required"),
    description: z.string(),
    cuisine: z.string(),
    difficulty: z.enum(["easy", "medium", "hard"]),
    servings: z.number().int().positive().nullable(),
    prepMinutes: z.number().int().min(0),
    cookMinutes: z.number().int().min(0),
    source: z.object({ name: z.string(), url: z.string() }).optional(),
    isPublic: z.boolean().optional(),
    ingredients: z.array(
      z.object({
        id: z.string().min(1),
        name: z.string().trim().min(1, "Ingredient name is required"),
        quantity: z.number().nullable(),
        unit: z.string().nullable(),
        note: optionalText,
        token: z.object({ shape: z.enum(TOKEN_SHAPES), color: z.string().min(1) }),
      }),
    ),
    steps: z
      .array(
        z.object({
          title: z.string().trim().optional(),
          text: z.string().trim().min(1, "Step text is required"),
          technique: z.enum(TECHNIQUES),
          heat: z.enum(["low", "medium", "high"]).optional(),
          timers: z.array(
            z.object({
              seconds: z.number().int().positive("Timer must be longer than 0 seconds"),
              mode: z.enum(["stay", "background"]),
              label: z.string(),
            }),
          ),
          cue: optionalText,
          uses: z.array(
            z.object({
              ingredientId: z.string(),
              portion: z.number().min(0).max(1).optional(),
              note: optionalText,
            }),
          ),
          scene: z.object({ vessel: z.enum(VESSELS), contents: z.array(z.string()) }).optional(),
        }),
      )
      .min(1, "A recipe needs at least one step"),
  })
  .superRefine((recipe, ctx) => {
    const ids = new Set<string>();
    for (const ing of recipe.ingredients) {
      if (ids.has(ing.id)) ctx.addIssue({ code: "custom", message: `Duplicate ingredient id "${ing.id}"` });
      ids.add(ing.id);
    }
    recipe.steps.forEach((step, i) => {
      for (const use of step.uses) {
        if (!ids.has(use.ingredientId)) {
          ctx.addIssue({
            code: "custom",
            message: `Step ${i + 1} uses unknown ingredient "${use.ingredientId}"`,
          });
        }
      }
      for (const id of step.scene?.contents ?? []) {
        if (!ids.has(id)) ctx.addIssue({ code: "custom", message: `Step ${i + 1} shows unknown ingredient "${id}"` });
      }
    });
  });

/** `saved` holds the timers the recipe has now. One over the limits is only accepted if it is among them, unchanged. */
export function parseRecipeInput(input: RecipeInput, saved: readonly StepTimer[] = []): z.output<typeof recipeInputSchema> {
  const result = recipeInputSchema.safeParse(input);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => {
      const where = issue.path.length ? `${issue.path.join(".")}: ` : "";
      return where + issue.message;
    });
    throw new Error(`Invalid recipe. ${problems.join("; ")}`);
  }
  const left = [...saved];
  for (const timer of result.data.steps.flatMap((step) => step.timers)) {
    if (!tooLong(timer) || takeSaved(left, timer)) continue;
    throw new Error(
      timer.seconds > MAX_TIMER_SECONDS
        ? "Invalid recipe. Timer can run for 24 hours at most"
        : `Invalid recipe. Timer name can have ${MAX_TIMER_NAME} characters at most`,
    );
  }
  return result.data;
}

export function buildRecipeRows(input: RecipeInput, recipeId: string, saved?: readonly StepTimer[]) {
  const recipe = parseRecipeInput(input, saved);
  const ingredientIds = new Map(recipe.ingredients.map((ing) => [ing.id, randomUUID()]));
  const stepIds = recipe.steps.map(() => randomUUID());

  return {
    cuisineName: recipe.cuisine.trim() || "Other",
    isPublic: recipe.isPublic,
    fields: {
      title: recipe.title.trim(),
      description: recipe.description,
      difficulty: recipe.difficulty,
      prepMinutes: recipe.prepMinutes,
      cookMinutes: recipe.cookMinutes,
      servings: recipe.servings,
      sourceName: recipe.source?.name ?? null,
      sourceUrl: recipe.source?.url ?? null,
    },
    ingredients: recipe.ingredients.map(
      (ing, position): Prisma.RecipeIngredientCreateManyInput => ({
        id: ingredientIds.get(ing.id)!,
        recipeId,
        position,
        name: ing.name,
        quantity: ing.quantity,
        unit: ing.unit,
        note: ing.note,
        tokenShape: ing.token.shape,
        tokenColor: ing.token.color,
      }),
    ),
    steps: recipe.steps.map(
      (step, position): Prisma.RecipeStepCreateManyInput => ({
        id: stepIds[position],
        recipeId,
        position,
        title: step.title || null,
        text: step.text,
        technique: step.technique,
        heat: step.heat,
        cue: step.cue,
        vessel: step.scene?.vessel,
        contents: step.scene?.contents.map((id) => ingredientIds.get(id)!) ?? [],
      }),
    ),
    timers: recipe.steps.flatMap((step, i) =>
      step.timers.map((timer, position): Prisma.StepTimerCreateManyInput => ({ stepId: stepIds[i], position, ...timer })),
    ),
    uses: recipe.steps.flatMap((step, i) =>
      step.uses.map(
        (use): Prisma.StepIngredientCreateManyInput => ({
          stepId: stepIds[i],
          ingredientId: ingredientIds.get(use.ingredientId)!,
          portion: use.portion ?? 1,
          note: use.note,
        }),
      ),
    ),
  };
}
