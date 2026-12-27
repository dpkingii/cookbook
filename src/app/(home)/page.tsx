import { ChevronRight, Link as LinkIcon, Plus } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/site/AppShell";
import { DishPicture } from "@/components/site/DishPicture";
import { ring } from "@/components/site/focus";
import { RecipeList } from "@/components/site/RecipeList";
import { SearchField } from "@/components/site/SearchField";
import { buttonGhost, buttonPrimary, heading, pageTitle, textLink } from "@/components/ui/styles";
import { getViewer } from "@/lib/auth/viewer";
import {
  countRecipes,
  listDishRecipes,
  listFavouriteRows,
  listHomeRecipes,
  listInProgress,
  listRecentlyCooked,
  type InProgress,
  type RecipeRow,
} from "@/lib/db/browse";
import { titleOf, type Recipe } from "@/lib/recipe/types";

const EXAMPLES_HREF = "/recipes?show=examples";

function Section({
  id,
  title,
  more,
  children,
}: {
  id: string;
  title: string;
  more?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-6 lg:mt-10">
      <div className="mb-2 flex min-h-11 items-center justify-between gap-4">
        <h2 id={id} className={heading}>
          {title}
        </h2>
        {more}
      </div>
      {children}
    </section>
  );
}

function ResumeCard({ cook }: { cook: InProgress }) {
  const { recipe, step, steps } = cook;
  return (
    <Link href={`/cook/${cook.recipeId}`} className={`sheet flex items-center gap-3.5 p-2.5 hover:bg-[var(--wash)] ${ring}`}>
      <span className="w-26 shrink-0">
        <DishPicture recipe={{ ingredients: recipe.ingredients, steps: recipe.steps.slice(0, step) }} />
      </span>
      <span className="min-w-0 flex-1 pr-1">
        <span className="line-clamp-2 break-words text-base font-semibold leading-snug">{cook.title}</span>
        <span className="mt-0.5 block text-sm text-[var(--mute)]">
          Step {step} of {steps}
        </span>
        <span className="block truncate text-sm text-[var(--mute)]">{titleOf(recipe.steps[step - 1])}</span>
        <span aria-hidden className="mt-2 block h-1 overflow-hidden rounded-full bg-[var(--rule)]">
          <span className="block h-full rounded-full bg-[var(--live)]" style={{ width: `${(step / steps) * 100}%` }} />
        </span>
      </span>
    </Link>
  );
}

function Examples({ rows, total, viewerId }: { rows: RecipeRow[]; total: number; viewerId: string | null }) {
  return (
    <Section
      id="examples"
      title="Or cook an example"
      more={
        total > rows.length && (
          <Link href={EXAMPLES_HREF} className={`${textLink} inline-flex min-h-11 items-center`}>
            See all
          </Link>
        )
      }
    >
      <p className="-mt-3 mb-3 text-sm text-[var(--mute)]">These are ours, to show how it works.</p>
      <RecipeList rows={rows} viewerId={viewerId} />
    </Section>
  );
}

function FirstRecipe({ dish }: { dish: Recipe | undefined }) {
  return (
    <section aria-labelledby="first" className="sheet mt-5 overflow-hidden lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:items-center">
      {dish && (
        <div className="grid h-36 place-items-center overflow-hidden bg-[var(--tile)] lg:h-full lg:min-h-52">
          <div className="w-52 lg:w-72">
            <DishPicture recipe={dish} />
          </div>
        </div>
      )}
      <div className="p-4 lg:p-8">
        <h2 id="first" className="text-xl font-bold tracking-[-0.01em]">
          Add your first recipe
        </h2>
        <p className="mb-4 mt-1 max-w-md text-base text-[var(--mute)]">
          Paste one you love. It becomes steps, pictures and timers you can cook from.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/recipes/new" className={`${buttonPrimary} grow lg:grow-0`}>
            Paste a recipe
          </Link>
          <Link href="/recipes/new?from=link" className={`${buttonGhost} grow gap-2 lg:grow-0`}>
            <LinkIcon aria-hidden size={20} strokeWidth={1.75} />
            Use a link
          </Link>
        </div>
      </div>
    </section>
  );
}

function AddCard() {
  return (
    <Link
      href="/recipes/new"
      className={`flex aspect-[13/9] w-full flex-col items-center justify-center gap-1 rounded-[16px] border border-dashed border-[var(--mute)] text-base font-semibold hover:bg-[var(--wash)] ${ring}`}
    >
      <Plus aria-hidden size={20} strokeWidth={1.75} />
      Add a recipe
    </Link>
  );
}

export default async function Home() {
  const viewerId = (await getViewer())?.id ?? null;
  const [{ own, examples }, progress, recent, favourites] = await Promise.all([
    listHomeRecipes(viewerId, { own: 7, examples: 12 }),
    viewerId ? listInProgress(viewerId) : [],
    viewerId ? listRecentlyCooked(viewerId, 4) : [],
    viewerId ? listFavouriteRows(viewerId, 4) : [],
  ]);
  const started = own.total > 0;
  const sample = examples.rows[0];
  const dishes = sample ? await listDishRecipes([sample.id], viewerId) : new Map<string, Recipe>();

  return (
    <AppShell>
      <h1 className={pageTitle}>What are you cooking?</h1>
      {started ? (
        <div className="mt-5">
          <SearchField count={await countRecipes(viewerId)} />
        </div>
      ) : (
        <FirstRecipe dish={sample && dishes.get(sample.id)} />
      )}

      {progress.length > 0 && (
        <Section id="progress" title="Pick up where you left off">
          <ul className="grid gap-3 lg:grid-cols-2 lg:gap-5">
            {progress.map((cook) => (
              <li key={cook.recipeId} className="min-w-0">
                <ResumeCard cook={cook} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {started && (
        <Section
          id="recipes"
          title={`Your recipes · ${own.total}`}
          more={
            own.total > own.rows.length && (
              <Link href="/my" className={`${textLink} inline-flex min-h-11 items-center`}>
                See all
              </Link>
            )
          }
        >
          <RecipeList rows={own.rows} viewerId={viewerId} last={<AddCard />} />
        </Section>
      )}
      {recent.length > 0 && (
        <Section id="recent" title="Cooked recently">
          <RecipeList rows={recent} viewerId={viewerId} />
        </Section>
      )}
      {favourites.length > 0 && (
        <Section id="favourites" title="Favourites">
          <RecipeList rows={favourites} viewerId={viewerId} />
        </Section>
      )}
      {!started && examples.total > 0 && <Examples {...examples} viewerId={viewerId} />}
      {started && sample && (
        <Link
          href={EXAMPLES_HREF}
          className={`mt-8 flex items-center gap-3.5 border-y border-[var(--rule)] py-2.5 hover:bg-[var(--wash)] lg:max-w-md ${ring}`}
        >
          <span className="w-20 shrink-0">
            <DishPicture recipe={dishes.get(sample.id) ?? { ingredients: [], steps: [] }} />
          </span>
          <span className="flex-1">
            <span className="block text-base font-semibold">Example recipes</span>
            <span className="block text-sm text-[var(--mute)]">{examples.total} to try</span>
          </span>
          <ChevronRight aria-hidden size={18} className="text-[var(--mute)]" />
        </Link>
      )}
    </AppShell>
  );
}
