"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { quietButton } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

export const PANEL_TITLE = "panel-title";

/** One part of the recipe opened over the editor: the whole screen on a phone, a window on a laptop. */
export function Panel({
  title,
  action,
  footer,
  onClose,
  children,
}: {
  title: string;
  /** Sits across from the way back. */
  action?: ReactNode;
  footer: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // The panel is inside the form, where Enter in a field would save the whole recipe.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={PANEL_TITLE}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === ref.current && onClose()}
      className="m-0 h-dvh max-h-none w-full max-w-none border-0 bg-white p-0 text-[var(--ink)] backdrop:bg-black/40 sm:m-auto sm:h-[min(52rem,90dvh)] sm:max-w-xl sm:rounded-[20px]"
    >
      <div className="flex h-full flex-col">
        <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-5 pb-1 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <button type="button" aria-label="Back to the recipe" onClick={onClose} className={cn(quietButton, "-ml-2.5 size-11 px-0 text-[var(--ink)]")}>
            <ChevronLeft aria-hidden size={22} strokeWidth={1.75} />
          </button>
          <h2 id={PANEL_TITLE} tabIndex={-1} className="text-base font-semibold outline-none">
            {title}
          </h2>
          <div className="-mr-2.5 justify-self-end">{action}</div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-1">{children}</div>
        <footer className="flex gap-2.5 border-t border-[var(--rule)] px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">{footer}</footer>
      </div>
    </dialog>
  );
}
