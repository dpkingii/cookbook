"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { errorClass, primaryButton, secondaryButton } from "./ui";

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel,
  busy = false,
  error,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  busy?: boolean;
  error?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // The browser would pick the first button, the one that can't be taken back.
      cancel.current?.focus();
      // With large text the focus would scroll the question itself out of sight.
      dialog.scrollTop = 0;
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-[calc(100%-2.5rem)] max-w-md rounded-[20px] border-0 bg-white p-5 text-[var(--ink)] backdrop:bg-black/40"
    >
      <h2 id="confirm-title" className="text-xl font-bold leading-tight tracking-[-0.01em]">
        {title}
      </h2>
      <div className="mt-2 text-base text-[var(--mute)]">{children}</div>
      {error && (
        <p role="alert" className={`mt-3 ${errorClass}`}>
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
        <button type="button" onClick={onConfirm} disabled={busy} className={primaryButton}>
          {busy ? "Working…" : confirmLabel}
        </button>
        <button ref={cancel} type="button" onClick={onCancel} disabled={busy} className={secondaryButton}>
          {cancelLabel}
        </button>
      </div>
    </dialog>
  );
}
