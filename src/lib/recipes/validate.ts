import { MAX_TIMER_NAME, MAX_TIMER_SECONDS, takeSaved } from "@/lib/recipe/types";
import { isBlankIngredient, parseQuantity, timerSecondsOf, type FormState, type TimerForm } from "./form";

export interface Issue {
  field: string;
  message: string;
}

const isWhole = (text: string) => /^\d+$/.test(text.trim());

const unchanged = (timer: TimerForm) =>
  timer.saved !== undefined && takeSaved([timer.saved], { seconds: timerSecondsOf(timer), mode: timer.mode, label: timer.label });

export function validateForm(form: FormState): Issue[] {
  const issues: Issue[] = [];
  const add = (field: string, message: string) => issues.push({ field, message });

  if (!form.title.trim()) add("title", "Give the recipe a title");
  if (form.servings.trim() && (!isWhole(form.servings) || Number(form.servings) < 1)) add("servings", "Servings must be a whole number, 1 or more, or left blank");
  if (form.prepMinutes.trim() && !isWhole(form.prepMinutes)) add("prepMinutes", "Prep time must be whole minutes, 0 or more");
  if (form.cookMinutes.trim() && !isWhole(form.cookMinutes)) add("cookMinutes", "Cook time must be whole minutes, 0 or more");

  form.ingredients.forEach((ing, i) => {
    if (isBlankIngredient(ing)) return;
    if (!ing.name.trim()) add(`ingredient-${i}-name`, `Ingredient ${i + 1} needs a name`);
    if (Number.isNaN(parseQuantity(ing.quantity))) {
      add(`ingredient-${i}-quantity`, `Ingredient ${i + 1}: use a number such as 2, 1/2 or 1.5`);
    }
  });

  if (form.steps.length === 0) add("add-step", "Add at least one step");
  form.steps.forEach((step, i) => {
    if (!step.text.trim()) add(`step-${i}-text`, `Step ${i + 1} has no text`);
    step.timers.forEach((timer, n) => {
      const field = `step-${i}-timer-${n}-minutes`;
      const at = step.timers.length > 1 ? `Step ${i + 1}, timer ${n + 1}` : `Step ${i + 1}`;
      if ([timer.minutes, timer.seconds].some((text) => text.trim() && !isWhole(text))) {
        add(field, `${at}: timer minutes and seconds must be whole numbers`);
      } else if (timerSecondsOf(timer) <= 0) {
        add(field, `${at}: set the timer to at least 1 second, or remove it`);
      } else if (timerSecondsOf(timer) > MAX_TIMER_SECONDS && !unchanged(timer)) {
        add(field, `${at}: a timer can run for 24 hours at most`);
      }
      if (timer.label.trim().length > MAX_TIMER_NAME && !unchanged(timer)) {
        add(`step-${i}-timer-${n}-label`, `${at}: keep the timer's name to ${MAX_TIMER_NAME} characters`);
      }
    });
  });

  return issues;
}
