import { NewRecipeFlow } from "@/components/editor/NewRecipeFlow";
import { AppShell } from "@/components/site/AppShell";
import { BackLink } from "@/components/site/BackLink";
import { getViewer } from "@/lib/auth/viewer";

export const metadata = { title: "New recipe" };

export default async function NewRecipePage({ searchParams }: PageProps<"/recipes/new">) {
  const viewer = await getViewer();
  const { from } = await searchParams;
  return (
    <AppShell noBar>
      <BackLink href="/">Back to recipes</BackLink>
      {/* Next keeps a page's state when only its query changes, which would keep a draft the person chose to leave. */}
      <NewRecipeFlow key={String(from)} canSave={Boolean(viewer && !viewer.isGuest)} fromLink={from === "link"} />
    </AppShell>
  );
}
