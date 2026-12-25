"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ring } from "./focus";

/** Not in TypeScript's DOM types yet. Its entries are only this site's pages, unlike `history`. */
declare global {
  interface Window {
    navigation?: { currentEntry: { index: number }; entries: () => { index: number; url: string | null }[] };
  }
}

/** How far back the nearest page is that isn't this recipe, its cook or its editor, or null if there is none. */
function stepsBack(recipeId: string): number | null {
  if (!window.navigation) return null;
  const own = [`/recipes/${recipeId}`, `/recipes/${recipeId}/edit`, `/cook/${recipeId}`];
  const here = window.navigation.currentEntry.index;
  const before = window.navigation.entries().slice(0, here);
  const target = before.findLast(({ url }) => url !== null && !own.includes(new URL(url).pathname));
  return target ? target.index - here : null;
}

/** Goes to the page the recipe was opened from if it was in the app, and to Home otherwise. */
export function BackButton({ recipeId }: { recipeId: string }) {
  const router = useRouter();
  return (
    <Link
      href="/"
      aria-label="Back"
      onNavigate={(event) => {
        const steps = stepsBack(recipeId);
        if (steps === null) return;
        event.preventDefault();
        // That page is shown as it was left, so Home would not list a cook started since.
        window.addEventListener("popstate", () => router.refresh(), { once: true });
        history.go(steps);
      }}
      className={`absolute left-4 top-4 grid size-11 place-items-center rounded-full bg-white ${ring}`}
    >
      <ChevronLeft aria-hidden size={22} strokeWidth={1.75} />
    </Link>
  );
}
