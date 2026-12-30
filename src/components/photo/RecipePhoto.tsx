"use client";

import { useRef, useState, useTransition } from "react";
import { Check, X } from "lucide-react";
import { dishTile } from "@/components/site/dish-tile";
import { ring } from "@/components/site/focus";
import { photoUrl } from "@/lib/photos/client";
import { choosePhoto } from "@/lib/recipes/actions";

export interface Choice {
  sessionId: string;
  version: number;
  /** The day of that cook. */
  when: string;
}

/** The viewer's own photo as the recipe's picture. With several, they can pick which. */
export function RecipePhoto({ title, photos, cover }: { title: string; photos: Choice[]; cover: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const shown = photos.find((p) => p.sessionId === (picked ?? cover)) ?? photos[0];

  function choose(sessionId: string) {
    dialog.current?.close();
    if (sessionId === shown.sessionId) return;
    setPicked(sessionId);
    setError(null);
    startTransition(async () => {
      const result = await choosePhoto(sessionId).catch(() => ({ error: "The photo could not be changed. Try again." }));
      if ("error" in result) {
        setPicked(null);
        setError(result.error);
      }
    });
  }

  return (
    <>
      <span className={dishTile}>
        {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by our own route */}
        <img src={photoUrl(shown.sessionId, shown.version)} alt={`Your ${title}`} className="size-full object-cover" />
      </span>
      {photos.length > 1 && (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}
          className={`absolute bottom-4 right-4 min-h-11 rounded-[14px] bg-white px-4 text-sm font-semibold ${ring}`}
        >
          Change photo
        </button>
      )}
      <span role="alert" className="absolute bottom-4 left-4 rounded-[12px] bg-white px-3 py-2 text-sm font-medium text-[var(--danger)] empty:hidden">
        {error}
      </span>

      <dialog
        ref={dialog}
        aria-labelledby="choose-photo"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-0 mt-auto max-h-[85dvh] w-full max-w-none rounded-t-[20px] border-0 bg-white p-0 text-[var(--ink)] backdrop:bg-black/40 sm:m-auto sm:max-w-md sm:rounded-[20px]"
      >
        <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5">
          <div className="flex items-center justify-between">
            <h2 id="choose-photo" className="text-xl font-bold tracking-[-0.01em]">
              Choose a photo
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => dialog.current?.close()}
              className={`-mr-2.5 grid size-11 place-items-center rounded-[12px] hover:bg-[var(--tile)] ${ring}`}
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <p className="text-base text-[var(--mute)]">Pick the newest to always show your latest.</p>
          <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4">
            {photos.map((p, i) => (
              <li key={p.sessionId}>
                <button
                  type="button"
                  aria-pressed={p === shown}
                  onClick={() => choose(p.sessionId)}
                  className={`block w-full rounded-[16px] text-left ${ring}`}
                >
                  <span className={`${dishTile} relative ${p === shown ? "outline-2 outline-offset-2 outline-[var(--ink)]" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by our own route */}
                    <img src={photoUrl(p.sessionId, p.version)} alt="" loading="lazy" className="size-full object-cover" />
                    {p === shown && (
                      <span aria-hidden className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-white">
                        <Check size={18} />
                      </span>
                    )}
                  </span>
                  <span className="mt-2 block text-sm font-semibold">{p.when}</span>
                  {i === 0 && <span className="block text-sm text-[var(--mute)]">Newest</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
