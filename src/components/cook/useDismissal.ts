import { useEffect, useRef } from "react";
import { useTapGuard } from "./useTapGuard";

/** Dismisses timer cards one tap at a time, and moves the focus from the card that went away to the next finished one, or to `fallback`. */
export function useDismissal(shown: number, fallback: string) {
  const root = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  const meant = useTapGuard();

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    const next = root.current?.querySelector<HTMLElement>("[data-finished]") ?? document.querySelector<HTMLElement>(fallback);
    next?.focus({ preventScroll: true });
  }, [shown, fallback]);

  const dismiss = (action: () => void) => {
    if (!meant("card")) return;
    moveFocus.current = true;
    action();
  };
  return { root, dismiss };
}
