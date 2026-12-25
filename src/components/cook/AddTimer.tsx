"use client";

import { useRef } from "react";
import { Plus, X } from "lucide-react";
import { buttonGhost } from "@/components/ui/styles";
import { focusRing } from "./focus";

const MINUTES = [1, 3, 5, 10, 15, 20];

export function AddTimer({ alone, disabled, onAdd }: { alone: boolean; disabled: boolean; onAdd: (seconds: number) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        aria-label="Add a timer"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => dialog.current?.showModal()}
        className={`flex shrink-0 items-center justify-center gap-2 rounded-[14px] border border-[var(--rule)] text-base font-semibold hover:bg-[var(--tile)] disabled:opacity-40 ${focusRing} ${
          alone ? "min-h-12 w-full" : "min-h-17 w-14"
        }`}
      >
        <Plus aria-hidden className="size-5" />
        {alone && "Add a timer"}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="add-timer-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
        className="m-0 mt-auto w-full max-w-none rounded-t-[20px] border-0 bg-white p-0 text-[var(--ink)] backdrop:bg-black/40 sm:m-auto sm:max-w-md sm:rounded-[20px]"
      >
        <div className="mx-auto max-w-xl px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5">
          <div className="flex items-center justify-between">
            <h2 id="add-timer-title" className="text-xl font-bold tracking-[-0.01em]">
              Add a timer
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => dialog.current?.close()}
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
                onClick={() => {
                  onAdd(minutes * 60);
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
