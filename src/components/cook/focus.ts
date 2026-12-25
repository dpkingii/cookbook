export const focusRing =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]";

/** For controls inside a scrolling box, which would cut off a ring drawn outside them. */
export const focusRingInside =
  "focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--ink)]";

/** Added to a `max-w-xl px-5` column on the screens that spread out on a laptop. */
export const wideColumn = "lg:max-w-6xl lg:px-10";

/** The steps themselves go wider still, for the picture beside the words. */
export const stepColumn = "lg:max-w-[1360px] lg:px-8";
