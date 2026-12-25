import { parseArgs } from "node:util";
import { sceneAt } from "../src/components/stage/contents";
import { LLM_MODELS, type LlmModel } from "../src/lib/import/llm";
import { loadCorpus, type CorpusRecipe } from "./lib/corpus";
import { SCENE_LABELS } from "./lib/scene-labels";

const USAGE = "npx tsx --env-file=.env.local scripts/audit-scenes.ts [--llm haiku|sonnet|gemini|gemini-lite] [--run name] [--guess] [--misses]";
const { values } = parseArgs({
  options: { llm: { type: "string" }, run: { type: "string" }, guess: { type: "boolean", default: false }, misses: { type: "boolean", default: false } },
});
if (values.llm && !(values.llm in LLM_MODELS)) {
  console.error(`Unknown model. ${USAGE}`);
  process.exit(1);
}

/** Scores the picture each labelled step would get. --guess ignores the importer's scenes, to compare with guessing from techniques. */
async function main() {
  const corpus = new Map<string, CorpusRecipe>();
  const keys = Object.keys(SCENE_LABELS);
  for (const host of new Set(keys.map((k) => k.split("/")[0]))) {
    const slugs = new Set(keys.filter((k) => k.startsWith(`${host}/`)).map((k) => k.slice(host.length + 1)));
    const llm = values.llm ? { model: values.llm as LlmModel, slugs, run: values.run } : undefined;
    for (const c of await loadCorpus(host, "", llm)) corpus.set(`${host}/${c.slug}`, c);
  }
  let total = 0;
  let vessels = 0;
  let right = 0;
  const misses: string[] = [];
  for (const [key, labels] of Object.entries(SCENE_LABELS)) {
    const draft = corpus.get(key)?.draft;
    const steps = (draft?.steps ?? []).map((s) => (values.guess ? { ...s, scene: undefined } : s));
    let ok = 0;
    for (const [anchor, want, has, not] of labels) {
      total += 1;
      const at = steps.findIndex((s) => s.text.replace(/\s+/g, " ").includes(anchor));
      if (!draft || at < 0) {
        misses.push(`  ${key.split("/")[1]}: lost | ${anchor}`);
        continue;
      }
      const scene = sceneAt({ ...draft, id: key, steps }, at, 0.5);
      const ids = new Set(scene.items.map((it) => it.ingredient.id));
      const vessel = want.includes(scene.vessel);
      const missing = has.filter((id) => !ids.has(id));
      const extra = not.filter((id) => ids.has(id));
      if (vessel) vessels += 1;
      if (vessel && !missing.length && !extra.length) ok += 1;
      else misses.push(`  ${key.split("/")[1]}: ${vessel ? "" : `${scene.vessel} not ${want.join("/")} `}${missing.length ? `missing ${missing.join(", ")} ` : ""}${extra.length ? `extra ${extra.join(", ")} ` : ""}| ${anchor}`);
    }
    right += ok;
    console.log(`${key.split("/")[1].padEnd(75)} ${ok}/${labels.length}`);
  }
  const pct = (n: number) => `${((n / total) * 100).toFixed(0)}%`;
  console.log(`\n${values.llm ?? "rules"}${values.guess ? ", guessed" : ""}: right vessel ${pct(vessels)}, right picture ${pct(right)} of ${total} steps`);
  if (values.misses) console.log(misses.join("\n"));
}

main();
