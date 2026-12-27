import { durationMinutes, HEADER_LENGTH } from "./timer";

export interface Header {
  servings?: number;
  prep?: number;
  cook?: number;
  total?: number;
}

const TIME = new RegExp(String.raw`\b(prep(?:aration)?|cook(?:ing)?|bak(?:e|ing)|roasting|total)(\s*time)?\s*([:–-])?\s*(${HEADER_LENGTH})`, "gi");
const PEOPLE = String.raw`(?:people|persons?|servings?|portions?)`;
const COUNT = String.raw`(?:about\s+)?(\d+)(?:\s*(?:to|[-–—])\s*\d+)?`;
const SERVES = new RegExp(
  String.raw`\b(?:(?:serves|servings?|feeds)\s*:?\s*${COUNT}(?:\s+${PEOPLE})?|(?:makes|yields?)\s*:?\s*${COUNT}(?:\s+(?!prep|cook|total)[a-z-]+){0,3}|${COUNT}\s+${PEOPLE})\b`,
  "gi",
);
const LEFTOVER = /[\s,;:.&/()*–-]|\band\b/gi;
const LABEL_ONLY = /^\**\s*(prep(?:aration)?\s*time|cook(?:ing)?\s*time|total\s*time|servings?|serves|yields?)\s*:?\s*\**$/i;

const NO_LENGTH = /^(?:prep(?:aration)?|cook(?:ing)?|total)\s*time\s*:/i;

const kindOf = (word: string) => (/^prep/i.test(word) ? "prep" : /^total/i.test(word) ? "total" : "cook");

/**
 * Takes servings and times out of a line and returns the rest of it. A sentence counts only when it says nothing else.
 * `sure` is for places that can't hold a step, so "Cook 10 minutes" is a time there and an instruction anywhere else.
 */
export function takeHeader(line: string, header: Header, sure: boolean): string {
  return line
    .split(/(?<=[.!?])\s+|\s*[|•·]\s*/)
    .filter((part) => {
      const found: Header = {};
      let clear = sure;
      let count = 0;
      const rest = part
        .replace(TIME, (_, word, time, colon, length) => {
          const kind = kindOf(word);
          found[kind] = durationMinutes(length) ?? undefined;
          count += 1;
          clear ||= Boolean(time || colon) || kind === "prep";
          return "";
        })
        .replace(SERVES, (_, a, b, c) => {
          found.servings = Number(a ?? b ?? c);
          count += 1;
          clear = true;
          return "";
        });
      // "Prep time: overnight" has nothing to read, and is no description either.
      if (count === 0 && NO_LENGTH.test(part)) return false;
      if (count === 0 || !clear || rest.replace(LEFTOVER, "")) return true;
      Object.assign(header, found);
      return false;
    })
    .join(" ")
    .trim();
}

/** Some sites put "Prep Time" on one line and "15 minutes" on the next. Joins them. */
export function joinLabels(lines: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const next = lines.slice(i + 1).findIndex(Boolean);
    const value = next < 0 ? "" : lines[i + 1 + next];
    if (LABEL_ONLY.test(lines[i]) && /^\d/.test(value)) {
      out.push(`${lines[i].replace(/[*:]/g, "").trim()}: ${value}`);
      i += next + 1;
    } else out.push(lines[i]);
  }
  return out;
}
