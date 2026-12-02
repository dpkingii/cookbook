import { readdir } from "node:fs/promises";
import { parseArgs } from "node:util";
import { LLM_MODELS, type LlmModel } from "../src/lib/import/llm";
import { loadCorpus, type CorpusRecipe } from "./lib/corpus";
import { FRESH_LABELS } from "./lib/fresh-labels";
import { stepFor } from "./lib/ground-truth";

const USAGE = "npx tsx --env-file=.env.local scripts/audit-fresh.ts [--llm haiku|sonnet|gemini|gemini-lite] [--misses]";
const { values } = parseArgs({ options: { llm: { type: "string" }, misses: { type: "boolean", default: false } } });
if (values.llm && !(values.llm in LLM_MODELS)) {
  console.error(`Unknown model. ${USAGE}`);
  process.exit(1);
}
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

async function main() {
  const corpus = new Map<string, CorpusRecipe>();
  for (const host of new Set(Object.keys(FRESH_LABELS).map((k) => k.split("/")[0]))) {
    const slugs = new Set((await readdir(`.cache/import/${host}`)).map((f) => f.replace(/\.html$/, "")));
    const llm = values.llm ? { model: values.llm as LlmModel, slugs } : undefined;
    for (const c of await loadCorpus(host, "", llm)) corpus.set(`${host}/${c.slug}`, c);
  }

  let total = 0;
  let found = 0;
  let correct = 0;
  const misses: string[] = [];
  for (const [key, labels] of Object.entries(FRESH_LABELS)) {
    const steps = corpus.get(key)?.draft.steps ?? [];
    let t = 0;
    let f = 0;
    let c = 0;
    for (const [sentence, want] of labels) {
      if (want === "skip" || want === "") continue;
      t += 1;
      const step = stepFor(sentence, steps);
      if (!step) {
        misses.push(`  ${key.split("/").pop()}: lost | ${sentence}`);
        continue;
      }
      f += 1;
      if (step.technique === want) c += 1;
      else misses.push(`  ${key.split("/").pop()}: ${step.technique} -> ${want} | ${sentence}`);
    }
    console.log(`${key.split("/").pop()!.padEnd(70)} ${pct(c / Math.max(1, f)).padStart(6)}  found ${f}/${t}, ${steps.length} steps`);
    total += t;
    found += f;
    correct += c;
  }
  console.log(`\n${values.llm ?? "rules"}: techniques ${pct(correct / Math.max(1, found))} of ${found} found (${total} labelled sentences)`);
  if (values.misses) console.log(misses.join("\n"));
}

main();
