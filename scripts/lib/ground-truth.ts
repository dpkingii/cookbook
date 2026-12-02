import { LAU_RECIPES } from "../../src/lib/recipe/lau";
import type { Recipe, Step, Technique } from "../../src/lib/recipe/types";
import type { CorpusRecipe } from "./corpus";
import { LABELS } from "./labels";

export interface TruthRow {
  slug: string;
  techniques: number;
  timers: number;
  steps: number;
  missing: string[];
  extra: string[];
  stepCounts: [made: number, imported: number];
  timerPairs: [string, string];
}

function counts(xs: string[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
  return m;
}

function diff(a: Map<string, number>, b: Map<string, number>): string[] {
  return [...a].flatMap(([k, n]) => Array<string>(Math.max(0, n - (b.get(k) ?? 0))).fill(k));
}

function techniqueJaccard(made: Technique[], got: Technique[]): { score: number; missing: string[]; extra: string[] } {
  const a = counts(made);
  const b = counts(got);
  const missing = diff(a, b);
  const extra = diff(b, a);
  const shared = made.length - missing.length;
  return { score: shared / (made.length + got.length - shared), missing, extra };
}

function timerScore(made: Step[], got: Step[]): number {
  const have = got.flatMap((s) => (s.timer ? [s.timer] : []));
  const want = made.flatMap((s) => (s.timer ? [s.timer] : []));
  const left = [...have];
  let hit = 0;
  for (const w of want) {
    const at = left.findIndex((g) => g.mode === w.mode && Math.abs(g.seconds - w.seconds) <= w.seconds * 0.25);
    if (at < 0) continue;
    left.splice(at, 1);
    hit += 1;
  }
  const union = want.length + have.length - hit;
  return union ? hit / union : 1;
}

const fmt = (steps: Step[]) => steps.flatMap((s) => (s.timer ? [`${s.timer.seconds}${s.timer.mode[0]}`] : [])).join(",");

export function compareToTruth(corpus: CorpusRecipe[]): { rows: TruthRow[]; overall: { techniques: number; timers: number; steps: number; combined: number } } {
  const rows: TruthRow[] = [];
  for (const made of LAU_RECIPES as Recipe[]) {
    const slug = `recipes-${made.source?.url.split("/").pop()}`;
    const got = corpus.find((c) => c.slug === slug);
    if (!got) continue;
    const t = techniqueJaccard(made.steps.map((s) => s.technique), got.draft.steps.map((s) => s.technique));
    rows.push({
      slug,
      techniques: t.score,
      timers: timerScore(made.steps, got.draft.steps),
      steps: Math.min(made.steps.length, got.draft.steps.length) / Math.max(made.steps.length, got.draft.steps.length),
      missing: t.missing,
      extra: t.extra,
      stepCounts: [made.steps.length, got.draft.steps.length],
      timerPairs: [fmt(made.steps), fmt(got.draft.steps)],
    });
  }
  const mean = (f: (r: TruthRow) => number) => rows.reduce((s, r) => s + f(r), 0) / Math.max(1, rows.length);
  const techniques = mean((r) => r.techniques);
  const timers = mean((r) => r.timers);
  const steps = mean((r) => r.steps);
  return { rows, overall: { techniques, timers, steps, combined: (techniques + timers + steps) / 3 } };
}

export interface LabelMiss {
  slug: string;
  text: string;
  got: Technique;
  want: Technique;
}

const norm = (t: string) => t.replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ");

/** The label text, and the same text without a leading step heading ("Cut the chicken. ") that the rule-based importer adds. */
function labelKeys(start: string): string[] {
  const rest = start.slice(start.indexOf(". ") + 2);
  return start.includes(". ") && rest.length >= 15 ? [norm(start), norm(rest)] : [norm(start)];
}

const words = (t: string) => t.toLowerCase().match(/[a-z0-9]+/g) ?? [];

/**
 * The step holding the labelled sentence: one that contains its text, else the step sharing most of its words. Labels
 * were copied from the rule-based importer, which rewrites "we'll cut" as "Cut", so other importers rarely match exactly.
 */
export function stepFor(start: string, steps: Step[]): Step | undefined {
  const keys = labelKeys(start);
  const exact = steps.find((s) => keys.some((k) => norm(s.text).includes(k)));
  if (exact) return exact;
  const want = words(start).slice(0, -1);
  let best: Step | undefined;
  let bestShare = 0.75;
  for (const s of steps) {
    const have = new Set(words(s.text));
    const share = want.filter((w) => have.has(w)).length / Math.max(1, want.length);
    if (share > bestShare) [best, bestShare] = [s, share];
  }
  return best;
}

/** Scores techniques against the hand labels. A labelled sentence is scored against the step that contains it; one found in no step counts as lost, not wrong. */
export function compareToLabels(corpus: CorpusRecipe[], keep: (slug: string) => boolean = () => true): { total: number; found: number; correct: number; misses: LabelMiss[] } {
  let total = 0;
  let found = 0;
  let correct = 0;
  const misses: LabelMiss[] = [];
  for (const [slug, labels] of Object.entries(LABELS)) {
    if (!keep(slug)) continue;
    const steps = corpus.find((c) => c.slug === `recipes-${slug}`)?.draft.steps ?? [];
    for (const [start, want] of labels) {
      total += 1;
      const step = stepFor(start, steps);
      if (!step) continue;
      found += 1;
      if (step.technique === want) correct += 1;
      else misses.push({ slug, text: step.text, got: step.technique, want });
    }
  }
  return { total, found, correct, misses };
}
