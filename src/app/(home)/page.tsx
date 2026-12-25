import { ChevronRight, Link as LinkIcon } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/site/AppShell";
import { DishPicture } from "@/components/site/DishPicture";
import { ring } from "@/components/site/focus";
import { RecipeList } from "@/components/site/RecipeList";
import { SearchField } from "@/components/site/SearchField";
import { display, textLink } from "@/components/ui/styles";
import { getViewer } from "@/lib/auth/viewer";
import {
  countRecipes,
  listFavouriteRows,
  listHomeRecipes,
  listInProgress,
  listRecentlyCooked,
  type InProgress,
} from "@/lib/db/browse";
import { titleOf } from "@/lib/recipe/types";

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
        <h2 id={id} className="text-xl font-bold tracking-[-0.01em]">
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

export default async function Home() {
  const viewerId = (await getViewer())?.id ?? null;
  const [count, recipes, progress, recent, favourites] = await Promise.all([
    countRecipes(viewerId),
    listHomeRecipes(viewerId, 12),
    viewerId ? listInProgress(viewerId) : [],
    viewerId ? listRecentlyCooked(viewerId, 4) : [],
    viewerId ? listFavouriteRows(viewerId, 4) : [],
  ]);

  return (
    <AppShell>
      <h1 className={`${display} text-[28px] leading-tight lg:text-4xl`}>What are you cooking?</h1>
      <div className="mt-5 grid gap-2.5 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-3">
        <SearchField count={count} />
        <Link
          href="/recipes/new?from=link"
          className={`flex min-h-[52px] items-center gap-3 rounded-[14px] border border-[var(--rule)] px-4 text-base font-semibold hover:bg-[var(--wash)] ${ring}`}
        >
          <LinkIcon aria-hidden size={20} strokeWidth={1.75} />
          <span className="flex-1">Add from a link</span>
          <ChevronRight aria-hidden size={18} className="text-[var(--mute)]" />
        </Link>
      </div>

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
      <Section
        id="recipes"
        title={recipes.own > 0 ? "Your recipes" : "Recipes"}
        more={
          <Link href="/recipes" className={`${textLink} inline-flex min-h-11 items-center`}>
            See all
          </Link>
        }
      >
        <RecipeList rows={recipes.rows} viewerId={viewerId} />
      </Section>
    </AppShell>
  );
}
