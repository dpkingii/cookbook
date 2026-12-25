import { NewRecipeFlow } from "@/components/editor/NewRecipeFlow";
import { AppShell } from "@/components/site/AppShell";
import { BackLink } from "@/components/site/BackLink";
import { pageTitle } from "@/components/ui/styles";
import { getViewer } from "@/lib/auth/viewer";

export const metadata = { title: "New recipe" };

export default async function NewRecipePage({ searchParams }: PageProps<"/recipes/new">) {
  const viewer = await getViewer();
  const fromLink = (await searchParams).from === "link";
  return (
    <AppShell noBar>
      <BackLink href="/">Back to recipes</BackLink>
      <p className="label mt-2">New recipe</p>
      <h1 className={`${pageTitle} mt-1 text-balance`}>Turn a recipe into a cook-along.</h1>
      <p className="mb-6 mt-2 max-w-xl text-base text-[var(--mute)]">
        Paste the text or a link. You can fix every step before you save, and watch each one play as you edit.
      </p>
      <NewRecipeFlow canSave={Boolean(viewer && !viewer.isGuest)} fromLink={fromLink} />
    </AppShell>
  );
}
