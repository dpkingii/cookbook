import { cn } from "@/lib/utils";

/** Shared class strings for the Cookbook look. See docs/design.md. */

const focus = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]";
const press =
  "transition-[background-color,opacity,scale] duration-100 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none motion-reduce:active:scale-100";

export const buttonPrimary = `inline-flex min-h-[52px] items-center justify-center rounded-[14px] bg-[var(--button)] px-6 text-base font-semibold text-white hover:opacity-90 ${press} ${focus}`;

export const buttonGhost = `inline-flex min-h-[52px] items-center justify-center rounded-[14px] border border-[var(--rule)] bg-white px-4 text-base font-semibold text-[var(--ink)] hover:bg-[var(--tile)] ${press} ${focus}`;

/** For an action that should not compete with the page it sits on. */
export const quietButton = cn(
  buttonGhost,
  "min-h-11 gap-2 border-transparent bg-transparent px-3 font-medium text-[var(--mute)] hover:bg-[var(--wash)] hover:text-[var(--ink)]",
);

export const textLink = `font-semibold text-[var(--live)] underline-offset-4 hover:underline ${focus}`;

/** A link inside a sentence, underlined so it does not depend on colour to be seen. */
export const inlineLink = `${textLink} underline`;

export const input = `w-full rounded-[12px] border border-transparent bg-[var(--tile)] px-3 py-3 text-base text-[var(--ink)] placeholder:text-[var(--mute)] ${focus}`;

/** Recipe names, step text, page titles. */
export const display = "font-bold tracking-[-0.02em] text-[var(--ink)]";

/** The one h1 of a page. */
export const pageTitle = `${display} text-[28px] leading-tight lg:text-4xl`;

/** A section's h2. */
export const heading = "text-lg font-bold tracking-[-0.01em] text-[var(--ink)]";

/** The one large figure of a finish screen: session time, streak. */
export const figure = "text-5xl font-bold leading-none tracking-[-0.03em] tabular-nums";

/** A row in a hairline list. */
export const listRow = "flex items-baseline justify-between gap-3 border-t border-[var(--rule)] py-3";

export const surface = "sheet";
