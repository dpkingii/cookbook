import Link from "next/link";
import { AppShell } from "@/components/site/AppShell";
import { ring } from "@/components/site/focus";
import { Pager } from "@/components/site/Pager";
import { RecipeList } from "@/components/site/RecipeList";
import { plural } from "@/components/stats/format";
import { getViewer } from "@/lib/auth/viewer";
import { listCuisineNames, listRecipePage } from "@/lib/db/browse";
import type { Difficulty } from "@/lib/recipe/types";
import { listSessions, toFinished } from "@/lib/sessions/queries";
import { weeklyStreak } from "@/lib/stats";
import { viewerTimeZone } from "@/lib/stats/viewer-time-zone";

const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

type Filters = { cuisine?: string; difficulty?: Difficulty };

function hrefFor(filters: Filters) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

function FilterRow({
  label,
  options,
  current,
  hrefOf,
}: {
  label: string;
  options: { name: string | undefined; text: string }[];
  current: string | undefined;
  hrefOf: (name: string | undefined) => string;
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap">
      {options.map(({ name, text }) => {
        const on = name === current;
        return (
          <Link
            key={text}
            href={hrefOf(name)}
            aria-current={on ? "true" : undefined}
            className={`inline-flex min-h-11 items-center px-3 text-base ${ring} ${
              on
                ? "bg-[var(--ink)] font-semibold text-white"
                : "text-[var(--ink)] hover:bg-[var(--wash)]"
            }`}
          >
            {text}
          </Link>
        );
      })}
    </nav>
  );
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function Home({ searchParams }: PageProps<"/">) {
  const viewer = await getViewer();
  const viewerId = viewer?.id ?? null;
  const params = await searchParams;
  const cuisine = first(params.cuisine) || undefined;
  const difficulty = DIFFICULTIES.find((d) => d === first(params.difficulty));
  const filters: Filters = { cuisine, difficulty };
  const filtered = Boolean(cuisine || difficulty);

  const [list, cuisines, entries] = await Promise.all([
    listRecipePage({ viewerId, cuisine, difficulty, page: first(params.page) }),
    listCuisineNames(),
    viewerId ? listSessions(viewerId) : [],
  ]);
  const finished = entries.map(toFinished).filter((s) => s !== null);
  const streak = weeklyStreak(finished, new Date(), await viewerTimeZone()).current;

  return (
    <AppShell tone="tomato">
      <header className="flex items-baseline justify-between gap-4">
        <h1 className="font-serif text-3xl font-medium tracking-[-0.02em] lg:text-5xl">
          <span className="lg:hidden">Cookbook</span>
          <span className="hidden lg:inline">What will you cook next?</span>
        </h1>
        {streak > 0 && <p className="label-caps">Streak · {plural(streak, "week")}</p>}
      </header>

      <section aria-labelledby="all" className="mt-8">
        <h2 id="all" className="label-caps">
          All recipes · {list.total}
        </h2>
        <div className="mt-2 lg:flex lg:flex-wrap lg:items-center lg:justify-between lg:gap-x-10">
          <FilterRow
            label="Filter by cuisine"
            current={cuisine}
            hrefOf={(name) => hrefFor({ ...filters, cuisine: name })}
            options={[{ name: undefined, text: "All cuisines" }, ...cuisines.map((name) => ({ name, text: name }))]}
          />
          <FilterRow
            label="Filter by difficulty"
            current={difficulty}
            hrefOf={(name) => hrefFor({ ...filters, difficulty: name as Difficulty | undefined })}
            options={[{ name: undefined, text: "Any difficulty" }, ...DIFFICULTIES.map((d) => ({ name: d, text: d[0].toUpperCase() + d.slice(1) }))]}
          />
        </div>

        {list.rows.length === 0 ? (
          <p className="mt-6 border-t border-[var(--rule)] pt-4 text-base text-[var(--mute)]">
            No recipes match.{" "}
            {filtered && (
              <Link href="/" className="font-medium text-[var(--ink)] underline underline-offset-4">
                Clear filters
              </Link>
            )}
          </p>
        ) : (
          <div className="mt-5">
            <RecipeList rows={list.rows} />
          </div>
        )}
        <Pager page={list.page} pages={list.pages} params={filters} />
      </section>
    </AppShell>
  );
}
