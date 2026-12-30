import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatAmount } from "@/components/cook/format";
import { MultiplePicker, ServingsStepper } from "@/components/cook/ServingsStepper";
import { DeleteRecipe } from "@/components/editor/DeleteRecipe";
import { FavoriteButton } from "@/components/editor/FavoriteButton";
import { PastCooks } from "@/components/photo/PastCooks";
import { RecipePhoto } from "@/components/photo/RecipePhoto";
import { AppShell } from "@/components/site/AppShell";
import { BackButton } from "@/components/site/BackButton";
import { DishPicture } from "@/components/site/DishPicture";
import { ring } from "@/components/site/focus";
import { formatMinutes, plural } from "@/components/stats/format";
import { buttonPrimary, heading, pageTitle, quietButton } from "@/components/ui/styles";
import { getViewer } from "@/lib/auth/viewer";
import { getRecipe } from "@/lib/db/recipes";
import { listCoverPhotos } from "@/lib/photos/store";
import { scaleOf, scaleRecipe } from "@/lib/recipe/scale";
import { titleOf } from "@/lib/recipe/types";
import { listPastCooks } from "@/lib/sessions/past";
import { canResume } from "@/lib/sessions/queries";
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
  const cover = (await listCoverPhotos(viewer?.id ?? null, [recipe.id])).get(recipe.id);
  const photos = past
    .flatMap(({ id, when, photoVersion }) => (photoVersion === null ? [] : [{ sessionId: id, version: photoVersion, when }]))
    .sort((a, b) => b.version - a.version);
  const unfinished = viewer !== null && (await canResume(viewer.id, recipe.id));

  const facts = [
    formatMinutes(recipe.prepMinutes + recipe.cookMinutes),
    plural(recipe.steps.length, "step"),
    recipe.difficulty[0].toUpperCase() + recipe.difficulty.slice(1),
  ].join(" · ");

  return (
    <AppShell noBar>
      <div className="lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-12">
        <div className="relative -mx-5 -mt-6 sm:mx-0 sm:mt-0 lg:sticky lg:top-10">
          <div className="max-sm:[&>span]:rounded-none">
            {cover ? <RecipePhoto title={recipe.title} photos={photos} cover={cover.sessionId} /> : <DishPicture recipe={recipe} />}
          </div>
          <BackButton recipeId={recipe.id} />
          {isMember && <FavoriteButton recipeId={recipe.id} initial={recipe.favorited} />}
        </div>

        <div className="min-w-0">
          <h1 className={`${pageTitle} mt-6 break-words lg:mt-0`}>{recipe.title}</h1>
          {recipe.source && (
            <a
              href={recipe.source.url}
              rel="noreferrer"
              className={`inline-flex min-h-11 items-center text-base text-[var(--mute)] underline decoration-[var(--rule)] underline-offset-4 hover:text-[var(--ink)] ${ring}`}
            >
              From {recipe.source.name}
            </a>
          )}
          <p className={`text-base ${recipe.source ? "" : "mt-2"}`}>{facts}</p>
          {recipe.description && <p className="mt-2 text-base text-[var(--mute)]">{recipe.description}</p>}
          {isOwner && !recipe.isPublic && (
            <p className="mt-2 text-sm text-[var(--mute)]">Private: only you can see this recipe.</p>
          )}

          <div
            data-action-bar
            className="fixed inset-x-0 bottom-0 z-20 flex justify-center border-t border-[var(--rule)] bg-white px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 lg:static lg:mt-6 lg:border-0 lg:p-0"
          >
            <Link href={`/cook/${recipe.id}${scale.query}`} className={`${buttonPrimary} w-full max-w-[33rem]`}>
              {unfinished ? "Resume cooking" : past.length > 0 ? "Cook it again" : "Start cooking"}
            </Link>
          </div>

          <section aria-labelledby="need" className="mt-8">
            <div className="flex flex-wrap items-start justify-between gap-x-3">
              <h2 id="need" className={`${heading} flex min-h-11 items-center`}>
                Ingredients
              </h2>
              {saved.servings === null ? (
                <MultiplePicker path={path} times={scale.factor} />
              ) : (
                <ServingsStepper path={path} serves={scale.serves!} base={saved.servings} />
              )}
            </div>
            <ul className="mt-1">
              {recipe.ingredients.map((ingredient) => (
                <li key={ingredient.id} className="flex min-h-12 items-center gap-4 border-b border-[var(--rule)] py-2.5 text-base">
                  <span className="min-w-0 flex-1 break-words first-letter:uppercase">
                    {ingredient.name}
                    {ingredient.note && <span className="text-[var(--mute)]">, {ingredient.note}</span>}
                  </span>
                  <span className="shrink-0 tabular-nums text-[var(--mute)]">{formatAmount(ingredient)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="steps" className="mt-10">
            <h2 id="steps" className={heading}>
              Steps
            </h2>
            <ol className="mt-2">
              {recipe.steps.map((step, i) => (
                <li key={i} className="border-b border-[var(--rule)]">
                  <details className="group">
                    <summary
                      className={`flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-[12px] py-2 text-base [&::-webkit-details-marker]:hidden ${ring}`}
                    >
                      <span className="w-6 shrink-0 tabular-nums text-[var(--mute)]">{i + 1}</span>
                      <span className="min-w-0 flex-1 break-words font-semibold">{titleOf(step)}</span>
                      <ChevronDown
                        aria-hidden
                        size={20}
                        strokeWidth={1.75}
                        className="shrink-0 text-[var(--mute)] group-open:rotate-180"
                      />
                    </summary>
                    <p className="break-words pb-4 pl-9 text-base leading-relaxed">{step.text}</p>
                  </details>
                </li>
              ))}
            </ol>
          </section>

          <PastCooks cooks={past} />

          {isOwner && (
            <div className="-ml-3 mt-8 flex flex-wrap gap-1">
              <Link href={`/recipes/${recipe.id}/edit`} className={quietButton}>
                Edit
              </Link>
              <DeleteRecipe recipeId={recipe.id} title={recipe.title} />
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
