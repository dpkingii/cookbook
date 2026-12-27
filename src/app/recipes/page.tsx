import Link from "next/link";
import { AppShell } from "@/components/site/AppShell";
import { BackLink } from "@/components/site/BackLink";
import { ring } from "@/components/site/focus";
import { Pager } from "@/components/site/Pager";
import { RecipeList } from "@/components/site/RecipeList";
import { SearchField } from "@/components/site/SearchField";
import { plural } from "@/components/stats/format";
import { inlineLink, pageTitle } from "@/components/ui/styles";
import { getViewer } from "@/lib/auth/viewer";
import { countRecipes, listCuisineNames, listRecipePage } from "@/lib/db/browse";

export const metadata = { title: "Recipes" };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

function hrefFor(q: string | undefined, cuisine: string | undefined) {
  const params = new URLSearchParams({ ...(q && { q }), ...(cuisine && { cuisine }) });
  return params.size > 0 ? `/recipes?${params}` : "/recipes";
}

export default async function RecipesPage({ searchParams }: PageProps<"/recipes">) {
  const viewerId = (await getViewer())?.id ?? null;
  const params = await searchParams;
  const q = first(params.q)?.trim() || undefined;
  const cuisine = first(params.cuisine) || undefined;
  const examples = first(params.show) === "examples";
  const [count, cuisines, list] = await Promise.all([
    countRecipes(viewerId),
    listCuisineNames(viewerId),
    listRecipePage({ viewerId, scope: examples ? "examples" : "catalogue", q, cuisine, page: first(params.page) }),
  ]);

  return (
    <AppShell>
      <BackLink href="/">Home</BackLink>
      <h1 className={`${pageTitle} mt-1`}>{examples ? "Example recipes" : "Recipes"}</h1>
      {!examples && (
        <>
          <div className="mt-5">
            <SearchField count={count} defaultValue={q} />
          </div>
          <nav aria-label="Filter by cuisine" className="mt-3 flex flex-wrap gap-2">
            {[undefined, ...cuisines].map((name) => (
              <Link
                key={name ?? ""}
                href={hrefFor(q, name)}
                aria-current={name === cuisine ? "true" : undefined}
                className={`inline-flex min-h-11 items-center rounded-[14px] border px-4 text-sm font-semibold ${ring} ${
                  name === cuisine
                    ? "border-[var(--button)] bg-[var(--button)] text-white"
                    : "border-[var(--rule)] hover:bg-[var(--wash)]"
                }`}
              >
                {name ?? "All"}
              </Link>
            ))}
          </nav>
        </>
      )}

      <section aria-labelledby="results" className="mt-6">
        <h2 id="results" className="label mb-3">
          {plural(list.total, "recipe")}
          {q && <> matching &ldquo;{q}&rdquo;</>}
        </h2>
        {list.rows.length > 0 ? (
          <RecipeList rows={list.rows} viewerId={viewerId} />
        ) : (
          <p className="text-base text-[var(--mute)]">
            {q && "Search looks at recipe names and ingredients, so try an ingredient such as garlic or tofu. "}
            <Link href="/recipes" className={inlineLink}>
              See all recipes
            </Link>
          </p>
        )}
        <Pager page={list.page} pages={list.pages} params={{ q, cuisine, show: examples ? "examples" : undefined }} />
      </section>
    </AppShell>
  );
}
