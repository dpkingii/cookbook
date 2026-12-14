import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildDraft } from "../../src/lib/import/draft";
import { extractJsonLdRecipe, inputFromJsonLd } from "../../src/lib/import/jsonld";
import { draftFromLlmSteps, LLM_MODELS, LLM_SYSTEM, requestLlmSteps, type LlmModel, type LlmSteps } from "../../src/lib/import/llm";
import type { RecipeDraft } from "../../src/lib/import/types";

export interface CorpusRecipe {
  slug: string;
  draft: RecipeDraft;
}

/**
 * With `llm`, only the recipes in `llm.slugs` are imported, through Claude; answers are cached so reruns cost nothing.
 * A different `llm.run` keeps its own answers, so the same prompt can be asked again to see how much the model varies.
 */
export async function loadCorpus(host: string, only = "", llm?: { model: LlmModel; slugs: Set<string>; run?: string }): Promise<CorpusRecipe[]> {
  const dir = path.join(".cache/import", host);
  const prompt = createHash("sha256").update(LLM_SYSTEM).digest("hex").slice(0, 8);
  const cacheDir = path.join(".cache/llm-import", llm ? LLM_MODELS[llm.model] : "", prompt, llm?.run ?? "", host);
  if (llm) await mkdir(cacheDir, { recursive: true });
  const files = (await readdir(dir)).filter((f) => f.endsWith(".html") && f.includes(only)).sort();
  const jobs = files.flatMap((f) => {
    const slug = f.replace(/\.html$/, "");
    return !llm || llm.slugs.has(slug) ? [{ f, slug }] : [];
  });

  const load = async ({ f, slug }: { f: string; slug: string }): Promise<CorpusRecipe | null> => {
    const data = extractJsonLdRecipe(await readFile(path.join(dir, f), "utf8"));
    if (!data) return null;
    const input = inputFromJsonLd(data, `https://${host}/${f}`);
    if (!llm) return { slug, draft: buildDraft(input) };
    const cached = path.join(cacheDir, `${slug}.json`);
    let out: LlmSteps;
    try {
      out = JSON.parse(await readFile(cached, "utf8"));
    } catch {
      console.error(`asking ${llm.model}: ${slug}`);
      try {
        out = await requestLlmSteps(input, llm.model);
      } catch (error) {
        console.error(`failed ${slug}: ${error instanceof Error ? error.message : error}`);
        return null;
      }
      await writeFile(cached, JSON.stringify(out, null, 1));
    }
    return { slug, draft: draftFromLlmSteps(input, out) };
  };

  const out: (CorpusRecipe | null)[] = [];
  for (let i = 0; i < jobs.length; i += 4) out.push(...(await Promise.all(jobs.slice(i, i + 4).map(load))));
  return out.filter((c): c is CorpusRecipe => c !== null);
}
