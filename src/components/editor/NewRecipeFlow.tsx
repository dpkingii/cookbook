"use client";

import { useState, useSyncExternalStore } from "react";
import { inlineLink, pageTitle } from "@/components/ui/styles";
import type { RecipeDraft } from "@/lib/import";
import { clearDraft, parseDraft, readDraft, subscribeToDraft, type SavedDraft } from "@/lib/recipes/draft-store";
import type { EditableRecipe } from "@/lib/recipes/form";
import { ImportPanel } from "./ImportPanel";
import { RecipeEditor } from "./RecipeEditor";
import { primaryButton, secondaryButton, sectionTitle } from "./ui";

type Stage =
  | { kind: "import" }
  | { kind: "draft"; recipe: EditableRecipe; warnings: string[] }
  | { kind: "restored"; draft: SavedDraft }
  | { kind: "scratch" };

function Unfinished({ draft, onContinue }: { draft: SavedDraft; onContinue: () => void }) {
  return (
    <section aria-labelledby="unfinished" className="sheet mb-7 max-w-xl p-4">
      <h2 id="unfinished" className={sectionTitle}>
        Finish the recipe you started?
      </h2>
      <p className="mb-4 mt-1 break-words text-base text-[var(--mute)]">
        {draft.form.title.trim() || "A recipe with no title yet"}. It is kept on this device until you save it.
      </p>
      <div className="flex flex-wrap gap-2.5">
        <button type="button" onClick={onContinue} className={primaryButton}>
          Continue
        </button>
        <button type="button" onClick={clearDraft} className={secondaryButton}>
          Throw it away
        </button>
      </div>
    </section>
  );
}

export function NewRecipeFlow({ canSave, fromLink }: { canSave: boolean; fromLink: boolean }) {
  const [stage, setStage] = useState<Stage>({ kind: "import" });
  const kept = useSyncExternalStore(subscribeToDraft, readDraft, () => null);
  const unfinished = stage.kind === "import" ? parseDraft(kept) : null;

  const account = !canSave && (
    <p className="mb-6 max-w-xl border-l-2 border-[var(--rule)] pl-3 text-base text-[var(--mute)]">
      You can try this without an account. To keep the recipe you will need to{" "}
      <a href="/login" target="_blank" className={inlineLink}>
        log in
      </a>{" "}
      or{" "}
      <a href="/signup" target="_blank" className={inlineLink}>
        sign up
      </a>
      .
    </p>
  );

  if (stage.kind !== "import")
    return (
      <RecipeEditor
        initial={stage.kind === "draft" ? stage.recipe : undefined}
        restored={stage.kind === "restored" ? stage.draft.form : undefined}
        warnings={stage.kind === "draft" ? stage.warnings : stage.kind === "restored" ? stage.draft.warnings : []}
        onStartOver={() => {
          clearDraft();
          setStage({ kind: "import" });
        }}
      />
    );

  return (
    <>
      <p className="label mt-2">New recipe</p>
      <h1 className={`${pageTitle} mt-1 text-balance`}>Turn a recipe into a cook-along.</h1>
      <p className="mb-6 mt-2 max-w-xl text-base text-[var(--mute)]">
        Paste the text or a link. You can check and fix every step before you save.
      </p>
      {unfinished && <Unfinished draft={unfinished} onContinue={() => setStage({ kind: "restored", draft: unfinished })} />}
      {account}
      <div className="max-w-xl">
        <ImportPanel
          fromLink={fromLink}
          onDraft={(draft: RecipeDraft) => {
            const { warnings, ...recipe } = draft;
            setStage({ kind: "draft", recipe, warnings });
          }}
          onScratch={() => setStage({ kind: "scratch" })}
        />
      </div>
    </>
  );
}
