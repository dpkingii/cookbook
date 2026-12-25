"use client";

import { Heart } from "lucide-react";
import { useState, useTransition } from "react";
import { ring } from "@/components/site/focus";
import { toggleFavorite } from "@/lib/recipes/actions";
import { errorClass } from "./ui";

export function FavoriteButton({ recipeId, initial }: { recipeId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function toggle() {
    const next = !on;
    setOn(next);
    setError(null);
    startTransition(async () => {
      const result = await toggleFavorite(recipeId, next);
      if ("error" in result) {
        setOn(!next);
        setError(result.error);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        aria-label="Favourite"
        aria-pressed={on}
        onClick={toggle}
        className={`absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white ${ring}`}
      >
        <Heart aria-hidden size={20} strokeWidth={1.75} className={on ? "fill-[var(--ink)]" : ""} />
      </button>
      <span role="alert" className={`${errorClass} absolute right-4 top-16 max-w-60 rounded-[12px] bg-white px-3 py-2 empty:hidden`}>
        {error}
      </span>
    </>
  );
}
