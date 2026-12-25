import Link from "next/link";
import { ring } from "@/components/site/focus";
import { MAX_SERVINGS, MULTIPLES } from "@/lib/recipe/scale";

const step = `inline-flex size-11 items-center justify-center rounded-[12px] text-2xl font-semibold text-[var(--live)] hover:bg-[var(--tile)] ${ring}`;
const off = "pointer-events-none opacity-40";

/** Fewer and more servings as links, so the amounts are worked out on the server and the choice lives in the URL. */
export function ServingsStepper({ path, serves, base }: { path: string; serves: number; base: number }) {
  const href = (n: number) => (n === base ? path : `${path}?serves=${n}`);
  return (
    <div className="grid grid-cols-[auto_auto_auto] items-center gap-x-1">
      <Link
        href={href(serves - 1)}
        replace
        scroll={false}
        aria-label="Fewer servings"
        aria-disabled={serves <= 1}
        tabIndex={serves <= 1 ? -1 : undefined}
        className={`${step} ${serves <= 1 ? off : ""}`}
      >
        −
      </Link>
      <p aria-live="polite" className="min-w-24 text-center text-base font-semibold tabular-nums">
        {serves} {serves === 1 ? "serving" : "servings"}
      </p>
      <Link
        href={href(serves + 1)}
        replace
        scroll={false}
        aria-label="More servings"
        aria-disabled={serves >= MAX_SERVINGS}
        tabIndex={serves >= MAX_SERVINGS ? -1 : undefined}
        className={`${step} ${serves >= MAX_SERVINGS ? off : ""}`}
      >
        +
      </Link>
      {serves !== base && (
        <Link href={path} replace scroll={false} className={`col-start-2 inline-flex min-h-11 items-center justify-center text-sm text-[var(--mute)] underline underline-offset-4 ${ring}`}>
          Reset to {base}
        </Link>
      )}
    </div>
  );
}

const label = (m: number) => (m === 0.5 ? "½×" : `${m}×`);

/** For a recipe that never said how many it serves: half, as written, double or triple. */
export function MultiplePicker({ path, times }: { path: string; times: number }) {
  return (
    <nav aria-label="Scale the recipe" className="flex items-center gap-2">
      {MULTIPLES.map((m) => {
        const on = m === times;
        return (
          <Link
            key={m}
            href={m === 1 ? path : `${path}?times=${m}`}
            replace
            scroll={false}
            aria-current={on ? "true" : undefined}
            className={`inline-flex h-11 min-w-11 items-center justify-center rounded-[12px] border px-2 text-base font-semibold ${ring} ${on ? "border-[var(--ink)] bg-[var(--ink)] text-white" : "border-[var(--rule)] bg-white"}`}
          >
            {label(m)}
          </Link>
        );
      })}
    </nav>
  );
}
