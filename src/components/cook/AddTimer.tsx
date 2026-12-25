"use client";

import { useRef, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { buttonGhost } from "@/components/ui/styles";
import { focusRing } from "./focus";
import type { TapGuard } from "./useTapGuard";

const MINUTES = [1, 3, 5, 10, 15, 20];

const PLACE = {
  alone: { button: "min-h-12 w-full", words: "" },
  beside: { button: "min-h-17 w-14 @max-[16rem]:min-h-11 @max-[16rem]:w-full", words: "hidden @max-[16rem]:inline" },
  below: { button: "min-h-11 w-full lg:min-h-17 lg:w-14", words: "lg:hidden" },
};

export function AddTimer({
  place,
  disabled,
  meant,
  onAdd,
  children,
}: {
  /** Where the button stands next to the other timers: by itself, at the end of their row, or on a line under a full row. */
  place: keyof typeof PLACE;
  /** Dimmed and inert, but still able to take the focus from a timer that was just dismissed. */
  disabled: boolean;
  meant: TapGuard;
  onAdd: (seconds: number, label: string) => void;
  /** Announcements to make while the sheet is open. */
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        data-add-timer
        aria-label="Add a timer"
        aria-haspopup="dialog"
        aria-disabled={disabled}
        onClick={(e) => meant(e) && !disabled && dialog.current?.showModal()}
        className={`flex shrink-0 items-center justify-center gap-2 rounded-[14px] border border-[var(--rule)] text-base font-semibold hover:bg-[var(--tile)] aria-disabled:cursor-default aria-disabled:opacity-40 ${focusRing} ${PLACE[place].button}`}
      >
        <Plus aria-hidden className="size-5" />
        <span className={PLACE[place].words}>Add a timer</span>
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="add-timer-title"
        onClick={(e) => {
          if (e.target === dialog.current && meant(e)) dialog.current.close();
        }}
        className="m-0 mt-auto w-full max-w-none rounded-t-[20px] border-0 bg-white p-0 text-[var(--ink)] backdrop:bg-black/40 sm:m-auto sm:max-w-md sm:rounded-[20px]"
      >
        <div className="mx-auto max-w-xl px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5">
          {children}
          <div className="flex items-center justify-between">
            <h2 id="add-timer-title" className="text-xl font-bold tracking-[-0.01em]">
              Add a timer
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={(e) => meant(e) && dialog.current?.close()}
              className={`-mr-2.5 grid size-11 place-items-center rounded-[12px] hover:bg-[var(--tile)] ${focusRing}`}
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {MINUTES.map((minutes) => (
              <button
                key={minutes}
                type="button"
                onClick={(e) => {
                  if (!meant(e)) return;
                  onAdd(minutes * 60, `${minutes} min timer`);
                  dialog.current?.close();
                }}
                className={buttonGhost}
              >
                {minutes} min
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
