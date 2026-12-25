import { useCallback, useRef } from "react";

const SAME_SPOT_MS = 600;

/**
 * For buttons whose place is taken by a different action once tapped. Returns false for a tap that follows another on
 * the same spot too soon to be meant for the new action.
 */
export function useTapGuard() {
  const last = useRef<{ spot: string | number; at: number } | null>(null);
  return useCallback((spot: string | number) => {
    const at = Date.now();
    if (last.current?.spot === spot && at - last.current.at < SAME_SPOT_MS) return false;
    last.current = { spot, at };
    return true;
  }, []);
}
