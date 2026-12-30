import { Heart } from "lucide-react";
import Link from "next/link";
import { listDishRecipes, type RecipeRow } from "@/lib/db/browse";
import { formatMinutes, plural } from "@/components/stats/format";
import { photoUrl } from "@/lib/photos/client";
import { listCoverPhotos, type CoverPhoto } from "@/lib/photos/store";
import type { Recipe } from "@/lib/recipe/types";
import { dishTile } from "./dish-tile";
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

function CardPicture({ photo, recipe }: { photo: CoverPhoto | undefined; recipe: Recipe | undefined }) {
  if (!photo) return <DishPicture recipe={recipe ?? { ingredients: [], steps: [] }} />;
  return (
    <span className={dishTile}>
      {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by our own route */}
      <img src={photoUrl(photo.sessionId, photo.version)} alt="" loading="lazy" className="size-full object-cover" />
    </span>
  );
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
  const ids = rows.map((r) => r.id);
  const [dishes, photos] = await Promise.all([listDishRecipes(ids, viewerId), listCoverPhotos(viewerId, ids)]);

  return (
    <ul className={cardGrid}>
      {rows.map((r) => (
        <li key={r.id} className="min-w-0">
          <Link href={`/recipes/${r.id}`} className={`group relative block rounded-[16px] ${ring}`}>
            <CardPicture photo={photos.get(r.id)} recipe={dishes.get(r.id)} />
            <span className="mt-2.5 line-clamp-2 break-words text-base font-semibold leading-snug group-hover:underline group-hover:decoration-[var(--rule)] group-hover:underline-offset-4">
              {r.title}
            </span>
            <span className="mt-0.5 block text-sm text-[var(--mute)]">{meta(r, showVisibility)}</span>
            {r.favorited && (
              <>
                <span aria-hidden className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-white">
                  <Heart size={16} className="fill-[var(--ink)] text-[var(--ink)]" />
                </span>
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
