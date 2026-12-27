import type { FormState } from "./form";

/** The new recipe being written, kept on the device until it is saved or thrown away. */
const KEY = "cookbook:draft";
const CHANGED = "cookbook:draft-changed";

export interface SavedDraft {
  form: FormState;
  warnings: string[];
}

export function readDraft(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** Null for a draft that an older version wrote differently, or that was cut short. */
export function parseDraft(raw: string | null): SavedDraft | null {
  if (!raw) return null;
  try {
    const { form, warnings } = JSON.parse(raw) as SavedDraft;
    const whole = typeof form.title === "string" && Array.isArray(form.ingredients) && form.steps.every((s) => Array.isArray(s.timers) && Array.isArray(s.uses));
    return whole && Array.isArray(warnings) ? { form, warnings } : null;
  } catch {
    return null;
  }
}

function change(write: () => void) {
  try {
    write();
  } catch {
    // Private windows and full storage keep nothing; the recipe is still there in the open page.
  }
  window.dispatchEvent(new Event(CHANGED));
}

export const writeDraft = (draft: SavedDraft) => change(() => localStorage.setItem(KEY, JSON.stringify(draft)));
export const clearDraft = () => change(() => localStorage.removeItem(KEY));

export function subscribeToDraft(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}
