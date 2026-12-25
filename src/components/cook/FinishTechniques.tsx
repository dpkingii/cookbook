import type { Recap } from "@/lib/stats/recap";
import { buttonGhost, listRow, pageTitle } from "@/components/ui/styles";
import { Footer } from "./Footer";
import { NextOrDone } from "./NextOrDone";
import { TechniqueNote } from "@/components/technique/TechniqueNote";
import { ordinal } from "./format";

const SOLID = 5;
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const word = (n: number) => WORDS[n] ?? String(n);

function headline(items: Recap["techniques"]["items"]) {
  const fresh = items.filter((t) => t.first).length;
  const practised = `${word(items.length)} practised`;
  if (fresh === 0) return `${practised}.`;
  if (items.length === 1) return `${practised}, and it was new.`;
  return `${practised}, ${fresh === items.length ? "all" : word(fresh).toLowerCase()} of them new.`;
}

function Meter({ count }: { count: number }) {
  return (
    <div role="img" aria-label={`${Math.min(count, SOLID)} of ${SOLID}`} className="flex shrink-0 gap-1">
      {Array.from({ length: SOLID }, (_, n) => (
        <span key={n} className={`h-1 w-5 rounded-full ${n < count ? "bg-[var(--ink)]" : "bg-[var(--rule)]"}`} />
      ))}
    </div>
  );
}

export function FinishTechniques({
  techniques,
  last,
  onNext,
  onBack,
}: {
  techniques: Recap["techniques"];
  last: boolean;
  onNext: () => void;
  onBack: () => void;
}) {
  return (
    <>
      <div className="mx-auto w-full max-w-xl flex-1 px-5 pb-8 pt-5">
        <p className="label">Techniques today</p>
        <h1 tabIndex={-1} className={`${pageTitle} mt-1 outline-none`}>
          {headline(techniques.items)}
        </h1>

        <ul className="mt-4">
          {techniques.items.map(({ technique, count, first }) => (
            <li key={technique} className="border-b border-[var(--rule)] pb-3 pt-1">
              <div className="flex items-center justify-between gap-4">
                <TechniqueNote technique={technique} className="min-h-11 text-base font-semibold" />
                <Meter count={count} />
              </div>
              <p className="label">
                {first ? <span className="font-semibold text-[var(--ink)]">First time.</span> : `${ordinal(count)} time.`}{" "}
                {count >= SOLID ? "Solid." : `${SOLID - count} more and this one is solid.`}
              </p>
            </li>
          ))}
        </ul>

        <div className={`${listRow} !border-t-0`}>
          <span className="text-base">Techniques</span>
          <span className="text-base font-semibold tabular-nums">
            {techniques.practised} of {techniques.total}
          </span>
        </div>
      </div>

      <Footer>
        <button type="button" onClick={onBack} className={buttonGhost}>
          Back
        </button>
        <NextOrDone last={last} onNext={onNext} />
      </Footer>
    </>
  );
}
