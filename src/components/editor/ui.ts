import { buttonGhost, buttonPrimary, heading, input, quietButton } from "@/components/ui/styles";
import type { Vessel } from "@/lib/recipe/types";
import { cn } from "@/lib/utils";

export const VESSEL_LABEL: Record<Vessel, string> = {
  board: "Cutting board",
  bowl: "Bowl",
  pan: "Pan or wok",
  pot: "Pot",
  tray: "Sheet pan",
  oven: "Oven",
  cooker: "Rice cooker",
  microwave: "Microwave",
  plate: "Plate",
  none: "No food",
};

export const inputClass = cn(
  input,
  "min-h-11 aria-[invalid=true]:border-[var(--danger)] aria-[invalid=true]:outline-[var(--ink)] disabled:opacity-60",
);

/** The browser draws a select's arrow hard against its right side; the clear border moves it in. */
export const selectClass = cn(inputClass, "min-h-[50px] border-r-[10px]");

export const primaryButton = cn(buttonPrimary, "gap-2 disabled:cursor-wait");

export const secondaryButton = cn(buttonGhost, "gap-2");

/** A timer or an ingredient of a step. */
export const chip = cn(buttonGhost, "min-h-11 rounded-[12px] px-3.5 font-medium");

/** The plus after the chips. */
export const iconChip = cn(chip, "size-11 px-0");

/** For reorder and remove controls; give it visible text. */
export const smallButton = cn(quietButton, "px-2.5 text-sm");

/** A section of the editor, set off from the one above by a hairline. */
export const section = "border-t border-[var(--rule)] pt-6 first:border-t-0 first:pt-0";

export const sectionTitle = heading;

export const labelClass = "block text-base font-medium";

export const hintClass = "text-sm text-[var(--mute)]";

export const errorClass = "text-sm font-medium text-[var(--danger)]";

export const checkbox = "size-5 shrink-0 accent-[var(--ink)]";
