import { notFound } from "next/navigation";
import { RecipeEditor } from "@/components/editor/RecipeEditor";
import { AppShell } from "@/components/site/AppShell";
import { BackLink } from "@/components/site/BackLink";
import { pageTitle } from "@/components/ui/styles";
import { getViewer } from "@/lib/auth/viewer";
import { getRecipe } from "@/lib/db/recipes";
import { editableOf } from "@/lib/recipes/form";

export const metadata = { title: "Edit recipe" };

export default async function EditRecipePage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer();
  if (!viewer || viewer.isGuest) notFound();
  const recipe = await getRecipe((await params).id, viewer.id);
  if (!recipe || recipe.ownerId !== viewer.id) notFound();

  return (
    <AppShell noBar>
      <BackLink href={`/recipes/${recipe.id}`}>Back to recipe</BackLink>
      <p className="label mt-2">Edit recipe</p>
      <h1 className={`${pageTitle} mb-6 mt-1 break-words`}>{recipe.title}</h1>
      <RecipeEditor initial={editableOf(recipe)} recipeId={recipe.id} />
    </AppShell>
  );
}
