import { useCallback, useRef, type MouseEvent } from "react";

export const DOUBLE_TAP_MS = 600;
export const SAME_SPOT_PX = 25;

export type TapGuard = (event: MouseEvent<HTMLElement>) => boolean;

/**
 * For buttons that move or change once tapped: returns false for the second half of a double tap, on the same
 * button or on another that has slid under the finger by then. A key press has no place on the screen, so it only counts
 * as a repeat on the same button.
 */
export function useTapGuard(): TapGuard {
  const last = useRef<{ button: HTMLElement; keyed: boolean; x: number; y: number; at: number } | null>(null);
  return useCallback(({ currentTarget: button, detail, clientX: x, clientY: y }) => {
    const at = Date.now();
    const keyed = detail === 0;
    const prev = last.current;
    if (prev && at - prev.at < DOUBLE_TAP_MS) {
      const sameSpot = !keyed && !prev.keyed && Math.hypot(x - prev.x, y - prev.y) < SAME_SPOT_PX;
      if (button === prev.button || sameSpot) return false;
    }
    last.current = { button, keyed, x, y, at };
    return true;
  }, []);
}
