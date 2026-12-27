"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

const marked = () => Boolean((history.state as { backGuard?: boolean } | null)?.backGuard);

/**
 * Asks before the browser's Back leaves the page while `active`. Back can't be stopped, so the page puts a copy
 * of itself on top of its history: Back lands on the page underneath, and `onBack` asks from there. Its `goBack`
 * goes on to where Back was going; without it the page stays, guarded again from the next tap or key.
 */
export function useBackGuard(active: boolean, onBack: (goBack: () => void) => void) {
  const router = useRouter();
  const latest = useRef({ active, onBack });
  const onCopy = useRef(false);
  const leaving = useRef(false);

  useEffect(() => {
    latest.current = { active, onBack };
  });

  /** Goes to the page before this one, or Home if this was the first. */
  const goBack = useCallback(() => {
    leaving.current = true;
    // The copy still counts after Back has left it.
    if (history.length <= 2) return router.replace("/");
    // That page is shown as it was left, so it would not know of a cook started since.
    window.addEventListener("popstate", () => router.refresh(), { once: true });
    history.go(marked() ? -2 : -1);
  }, [router]);

  useEffect(() => {
    const address = location.pathname + location.search;
    // The copy outlives a reload, and is still there on coming back to this page.
    onCopy.current = marked();
    const onPopState = () => {
      if (leaving.current || location.pathname + location.search !== address) return;
      const cameFromCopy = onCopy.current;
      onCopy.current = marked();
      if (!cameFromCopy || onCopy.current) return;
      if (latest.current.active) latest.current.onBack(goBack);
      else goBack();
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [goBack]);

  useEffect(() => {
    if (!active) return;
    const arm = () => {
      if (leaving.current || marked()) return;
      history.pushState({ backGuard: true }, "");
      onCopy.current = true;
    };
    // Browsers skip history entries added without a touch or a key, so anything else waits for the next one.
    if (navigator.userActivation?.isActive ?? true) arm();
    const gestures = ["pointerup", "keydown"];
    gestures.forEach((gesture) => window.addEventListener(gesture, arm));
    return () => gestures.forEach((gesture) => window.removeEventListener(gesture, arm));
  }, [active]);
}
