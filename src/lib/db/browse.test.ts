import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { RecipeInput } from "./mapping";

process.env.DATABASE_URL = "postgresql://nickpeng@localhost:5432/cookbook_test";

const { prisma } = await import("./client");
const { createRecipe, getRecipe } = await import("./recipes");
const { countRecipes, listCuisineNames, listDishRecipes, listHomeRecipes, listRecipePage } = await import("./browse");

const reachable = await prisma.$queryRaw`select 1`.then(
  () => true,
  () => false,
);
if (!reachable) {
  console.warn("Skipping browse integration tests: cookbook_test is unreachable.");
}

const tag = `b${randomUUID().slice(0, 8)}`;

describe.skipIf(!reachable)("recipe lists", () => {
  let ownerId = "";
  let otherId = "";
  let shared = "";
  let older = "";
  let newer = "";
  let hidden = "";

  const make = (title: string, isPublic: boolean, owner: string) => {
    const input: RecipeInput = {
      title: `${tag} ${title}`,
      description: "",
      cuisine: `${tag}-${title}`,
      difficulty: "easy",
      servings: 2,
      prepMinutes: 1,
      cookMinutes: 2,
      isPublic,
      ingredients: [{ id: "egg", name: "egg", quantity: 1, unit: null, token: { shape: "round", color: "#f2d544" } }],
      steps: [{ text: "Fry the egg.", technique: "fry", timers: [], uses: [{ ingredientId: "egg" }] }],
    };
    return createRecipe(input, owner);
  };

  beforeAll(async () => {
    ownerId = (await prisma.user.create({ data: { email: `${tag}-a@test.local`, username: `${tag}-a`, name: "A" } })).id;
    otherId = (await prisma.user.create({ data: { email: `${tag}-b@test.local`, username: `${tag}-b`, name: "B" } })).id;
    shared = await make("shared", true, otherId);
    older = await make("older", false, ownerId);
    newer = await make("newer", false, ownerId);
    hidden = await make("hidden", false, otherId);
    // Seeded recipes have no owner.
    await prisma.recipe.update({ where: { id: shared }, data: { userId: null } });
  });

  afterAll(async () => {
    await prisma.recipe.deleteMany({ where: { id: { in: [shared, older, newer, hidden].filter(Boolean) } } });
    await prisma.user.deleteMany({ where: { id: { in: [ownerId, otherId].filter(Boolean) } } });
    await prisma.cuisine.deleteMany({ where: { name: { startsWith: tag } } });
    await prisma.$disconnect();
  });

  it("loads whole recipes for pictures, but only those the viewer can see", async () => {
    const ids = [shared, older, randomUUID()];
    const seen = async (viewerId: string | null) => [...(await listDishRecipes(ids, viewerId)).keys()].sort();
    expect(await seen(ownerId)).toEqual([shared, older].sort());
    expect(await seen(otherId)).toEqual([shared]);
    expect(await seen(null)).toEqual([shared]);
    expect((await listDishRecipes([older], ownerId)).get(older)).toEqual(await getRecipe(older, ownerId));
  });

  it("loads nothing for an empty list", async () => {
    expect(await listDishRecipes([], ownerId)).toEqual(new Map());
  });

  it("keeps the viewer's own recipes on Home, newest first, apart from the examples", async () => {
    const ids = (list: { rows: { id: string }[] }) => list.rows.map((r) => r.id);
    const take = { own: 1000, examples: 1000 };
    const mine = await listHomeRecipes(ownerId, take);
    expect([ids(mine.own), mine.own.total]).toEqual([[newer, older], 2]);
    expect(ids(mine.examples)).toContain(shared);

    const first = await listHomeRecipes(ownerId, { own: 1, examples: 1 });
    expect([ids(first.own), first.own.total]).toEqual([[newer], 2]);

    const guest = await listHomeRecipes(null, take);
    expect(guest.own).toEqual({ rows: [], total: 0 });
    expect(ids(guest.examples)).toContain(shared);
  });

  it("does not call another person's public recipe an example", async () => {
    const theirs = await make("theirs", true, otherId);
    const { examples } = await listHomeRecipes(ownerId, { own: 1, examples: 1000 });
    const page = await listRecipePage({ viewerId: ownerId, scope: "examples", q: tag });
    await prisma.recipe.delete({ where: { id: theirs } });
    expect(examples.rows.map((r) => r.id)).not.toContain(theirs);
    expect(page.rows.map((r) => r.id)).toEqual([shared]);
  });

  it("counts public recipes and the viewer's own, but not other people's private ones", async () => {
    // Other test files add public recipes to this database meanwhile, so the counts are taken again until they line up.
    await vi.waitFor(async () => {
      const counts = [prisma.recipe.count({ where: { isPublic: true } }), countRecipes(null), countRecipes(ownerId), countRecipes(otherId)];
      const [everyone, guest, owner, other] = await Promise.all(counts);
      expect([guest, owner, other]).toEqual([everyone, everyone + 2, everyone + 1]);
    });
  });

  it("names the cuisines the viewer can see", async () => {
    expect(await listCuisineNames(ownerId)).toEqual(expect.arrayContaining([`${tag}-shared`, `${tag}-older`]));
    expect(await listCuisineNames(null)).not.toContain(`${tag}-older`);
  });
});
