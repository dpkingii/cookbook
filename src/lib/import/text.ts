import { buildDraft, type DraftInput } from "./draft";
import { joinLabels, takeHeader, type Header } from "./header";
import { parseIngredientLine } from "./ingredient";
import { isInstruction } from "./steps";
import type { RecipeDraft } from "./types";

const ING_HEADING = /^(?:#{1,6}\s*)?\**\s*(?:ingredients?|what you(?:'ll| will)? need|you(?:'ll| will) need)\s*(?:\(([^)]*)\)|for\s+(\d+)(?:\s+\w+)?)?\s*:?\s*\**$/i;
const STEP_HEADING = /^(?:#{1,6}\s*)?\**\s*(?:instructions?|directions?|method|steps?|preparation|procedure|how to make(?: it)?)\s*:?\s*\**$/i;
const MARKER = /^\s*(?:[-*•·▪◦–]\s+|\d+[.)]\s+|step\s*\d+\s*[.:)-]?\s*)/i;
const QUANTITY_START = /^(?:\d|[½⅓⅔¼¾⅛⅜⅝⅞]|an? (?:handful|pinch|dash|couple|few|sprig|knob|splash)\b)/i;

const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;

function looksLikeIngredient(line: string): boolean {
  if (/\bto taste$/i.test(line) && wordCount(line) <= 5) return true;
  if (!QUANTITY_START.test(line)) return false;
  const parsed = parseIngredientLine(line);
  if (!parsed.name) return false;
  return parsed.unit !== null || (wordCount(line) <= 6 && !/[.!?]$/.test(line));
}

function looksLikeStep(line: string): boolean {
  return wordCount(line) >= 4 && isInstruction(line);
}

function stripMarker(line: string): string {
  return line.replace(MARKER, "").trim();
}

export function draftFromText(text: string): RecipeDraft {
  return buildDraft(inputFromText(text));
}

export function inputFromText(text: string): DraftInput {
  const lines = joinLabels(String(text ?? "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u200b-\u200d\ufeff]/g, "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim()));

  const hasHeadings = lines.some((l) => ING_HEADING.test(l) || STEP_HEADING.test(l));
  const header: Header = {};
  const head: string[] = [];
  const ingredientLines: string[] = [];
  const stepLines: string[] = [];
  const warnings: string[] = [];

  let mode: "head" | "ing" | "steps" = "head";
  let sub = "";
  let titleTaken = false;

  for (const full of lines) {
    const ingredients = full.match(ING_HEADING);
    if (ingredients) {
      takeHeader(ingredients[1] ?? (ingredients[2] ? `Serves ${ingredients[2]}` : ""), header, true);
      mode = "ing";
      continue;
    }
    if (STEP_HEADING.test(full)) {
      mode = "steps";
      continue;
    }

    const line = takeHeader(full, header, mode === "head" && hasHeadings && head.length > 0);
    if (!line) continue;

    const bare = stripMarker(line);
    if (!bare) continue;

    if (mode === "head" && hasHeadings) {
      head.push(bare);
      continue;
    }

    if (mode === "head") {
      if (!titleTaken) {
        titleTaken = true;
        const titleLike = !/[.!?]$/.test(bare) && bare.length <= 80 && wordCount(bare) <= 10 && !looksLikeIngredient(bare) && !looksLikeStep(bare);
        if (titleLike) {
          head.push(bare);
          continue;
        }
      }
      if (looksLikeIngredient(bare)) ingredientLines.push(bare);
      else stepLines.push(line);
      continue;
    }

    if (mode === "ing") {
      const heading = bare.match(/^([^:]{1,40}):$/);
      if (heading && !QUANTITY_START.test(bare)) {
        sub = /^for\b/i.test(heading[1]) ? heading[1].toLowerCase() : `for the ${heading[1].toLowerCase()}`;
        continue;
      }
      if (!looksLikeIngredient(bare) && (wordCount(bare) >= 6 || /[.!?]$/.test(bare)) && looksLikeStep(bare)) {
        mode = "steps";
        stepLines.push(line);
        continue;
      }
      ingredientLines.push(sub ? `${bare}, ${sub}` : bare);
      continue;
    }

    if (!/:$/.test(bare)) stepLines.push(line);
  }

  const title = head.length ? head[0] : "";
  if (!title) warnings.push("No title was found, so the recipe is called Untitled recipe.");

  const numbered = stepLines.some((l) => MARKER.test(l));
  const steps: { text: string }[] = [];
  for (const l of stepLines) {
    const body = stripMarker(l);
    if (!body) continue;
    if (numbered && !MARKER.test(l) && steps.length) steps[steps.length - 1].text += ` ${body}`;
    else steps.push({ text: body });
  }

  return {
    title,
    description: head.slice(1).join(" "),
    servings: header.servings,
    prepMinutes: header.prep,
    cookMinutes: header.cook,
    totalMinutes: header.total,
    ingredientLines,
    steps,
    warnings,
  };
}
