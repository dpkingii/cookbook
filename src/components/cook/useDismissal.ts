import { useEffect, useRef } from "react";

/** Dismisses timer cards, moving the focus from the card that went away to the next finished one, or to `fallback`. */
export function useDismissal(shown: number, fallback: string) {
  const root = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    const next = root.current?.querySelector<HTMLElement>("[data-finished]") ?? document.querySelector<HTMLElement>(fallback);
    next?.focus({ preventScroll: true });
  }, [shown, fallback]);

  const dismiss = (action: () => void) => {
    moveFocus.current = true;
    action();
  };
  return { root, dismiss };
}
