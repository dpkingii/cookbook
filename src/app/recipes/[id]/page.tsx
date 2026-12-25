import Link from "next/link";
import { notFound } from "next/navigation";
import { HeroStage } from "@/components/cook/HeroStage";
import { formatAmount } from "@/components/cook/format";
import { MultiplePicker, ServingsStepper } from "@/components/cook/ServingsStepper";
import { DeleteRecipe } from "@/components/editor/DeleteRecipe";
import { FavoriteButton } from "@/components/editor/FavoriteButton";
import { PastCooks } from "@/components/photo/PastCooks";
import { AppShell } from "@/components/site/AppShell";
import { IngredientToken } from "@/components/stage";
import { buttonGhost, buttonPrimary, textLink } from "@/components/ui/styles";
import { getViewer } from "@/lib/auth/viewer";
import { getRecipe } from "@/lib/db/recipes";
import { scaleOf, scaleRecipe } from "@/lib/recipe/scale";
import { listPastCooks } from "@/lib/sessions/past";
import { viewerTimeZone } from "@/lib/stats/viewer-time-zone";

export async function generateMetadata({ params }: PageProps<"/recipes/[id]">) {
  const viewerId = (await getViewer())?.id ?? null;
  return { title: (await getRecipe((await params).id, viewerId))?.title };
}

export default async function RecipePage({ params, searchParams }: PageProps<"/recipes/[id]">) {
  const viewer = await getViewer();
  const saved = await getRecipe((await params).id, viewer?.id ?? null);
  if (!saved) notFound();
  const scale = scaleOf(saved, await searchParams);
  const recipe = scaleRecipe(saved, scale.factor);
  const path = `/recipes/${recipe.id}`;
  const isOwner = Boolean(viewer && recipe.ownerId === viewer.id);
  const isMember = Boolean(viewer && !viewer.isGuest);
  const past = viewer ? await listPastCooks(viewer.id, recipe.id, await viewerTimeZone()) : [];

  const facts = [
    ["Prep", `${recipe.prepMinutes} min`],
    ["Cook", `${recipe.cookMinutes} min`],
    ["Serves", recipe.servings === null ? "—" : String(recipe.servings)],
    ["Steps", String(recipe.steps.length)],
  ];

  return (
    <AppShell tone="pink">
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start lg:gap-14">
        <div>
          <p className="label-caps">
            {recipe.cuisine} · {recipe.difficulty}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-[-0.02em] sm:text-4xl xl:text-5xl xl:leading-[1.05]">
            {recipe.title}
          </h1>
          {recipe.description && <p className="mt-3 text-base text-[var(--mute)]">{recipe.description}</p>}
          {recipe.source && (
            <p className="mt-2 text-sm text-[var(--mute)]">
              Adapted from{" "}
              <a href={recipe.source.url} className={textLink} rel="noreferrer">
                {recipe.source.name}
              </a>
            </p>
          )}

          <dl className="sheet mt-6 grid grid-cols-4 gap-x-2 px-3 py-4 sm:px-4">
            {facts.map(([term, value]) => (
              <div key={term}>
                <dt className="label-caps">{term}</dt>
                <dd className="mt-1 whitespace-nowrap font-serif text-xl font-medium tabular-nums sm:text-2xl lg:text-xl xl:text-2xl">{value}</dd>
              </div>
            ))}
          </dl>

          <Link href={`/cook/${recipe.id}${scale.query}`} className={`${buttonPrimary} mt-6 w-full`}>
            {past.length > 0 ? "Cook it again" : "Cook this"}
          </Link>

          {(isMember || isOwner) && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {isMember && <FavoriteButton recipeId={recipe.id} initial={recipe.favorited} />}
              {isOwner && (
                <>
                  <Link href={`/recipes/${recipe.id}/edit`} className={buttonGhost}>
                    Edit
                  </Link>
                  <DeleteRecipe recipeId={recipe.id} title={recipe.title} />
                </>
              )}
            </div>
          )}
          {isOwner && !recipe.isPublic && (
            <p className="mt-3 text-sm text-[var(--mute)]">Private: only you can see this recipe.</p>
          )}

          <PastCooks cooks={past} />

          <div className="mt-8 lg:hidden">
            <HeroStage recipe={recipe} />
          </div>

          <section aria-labelledby="need" className="mt-10">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 id="need" className="label-caps">
                You&rsquo;ll need
              </h2>
              {saved.servings === null ? (
                <MultiplePicker path={path} times={scale.factor} />
              ) : (
                <ServingsStepper path={path} serves={scale.serves!} base={saved.servings} />
              )}
            </div>
            <ul className="sheet px-4 [&>li:first-child]:border-t-0">
              {recipe.ingredients.map((ingredient) => (
                <li key={ingredient.id} className="flex min-h-12 items-center gap-3 border-t border-[var(--rule)] py-2">
                  <IngredientToken ingredient={ingredient} size={28} />
                  <span className="min-w-0 flex-1 text-base">
                    {ingredient.name}
                    {ingredient.note && <span className="text-[var(--mute)]">, {ingredient.note}</span>}
                  </span>
                  <span className="shrink-0 text-base font-medium tabular-nums">{formatAmount(ingredient)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div className="sticky top-10 hidden lg:block">
          <HeroStage recipe={recipe} />
        </div>
      </div>
    </AppShell>
  );
}
