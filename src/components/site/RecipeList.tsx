import { Heart } from "lucide-react";
import Link from "next/link";
import { listDishRecipes, type RecipeRow } from "@/lib/db/browse";
import { formatMinutes, plural } from "@/components/stats/format";
import { DishPicture } from "./DishPicture";
import { ring } from "./focus";

export const cardGrid = "grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:gap-x-5 lg:gap-y-8 xl:grid-cols-4";

function meta(r: RecipeRow, showVisibility: boolean) {
  return [
    formatMinutes(r.minutes),
    r.cooked > 0 && `cooked ${plural(r.cooked, "time")}`,
    showVisibility && (r.isPublic ? "public" : "private"),
  ]
    .filter(Boolean)
    .join(" · ");
}

export async function RecipeList({
  rows,
  viewerId,
  showVisibility = false,
  last,
}: {
  rows: RecipeRow[];
  viewerId: string | null;
  showVisibility?: boolean;
  /** One more cell after the recipes. */
  last?: React.ReactNode;
}) {
  const dishes = await listDishRecipes(rows.map((r) => r.id), viewerId);

  return (
    <ul className={cardGrid}>
      {rows.map((r) => (
        <li key={r.id} className="min-w-0">
          <Link href={`/recipes/${r.id}`} className={`group relative block rounded-[16px] ${ring}`}>
            <DishPicture recipe={dishes.get(r.id) ?? { ingredients: [], steps: [] }} />
            <span className="mt-2.5 line-clamp-2 break-words text-base font-semibold leading-snug group-hover:underline group-hover:decoration-[var(--rule)] group-hover:underline-offset-4">
              {r.title}
            </span>
            <span className="mt-0.5 block text-sm text-[var(--mute)]">{meta(r, showVisibility)}</span>
            {r.favorited && (
              <>
                <Heart aria-hidden size={16} className="absolute right-3 top-3 fill-[var(--ink)] text-[var(--ink)]" />
                <span className="sr-only">Favourite</span>
              </>
            )}
          </Link>
        </li>
      ))}
      {last && <li className="min-w-0">{last}</li>}
    </ul>
  );
}
