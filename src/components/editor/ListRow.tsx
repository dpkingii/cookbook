import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { errorClass, smallButton } from "./ui";

/** A step or an ingredient in the recipe's list: opens on a tap, or moves up and down while reordering. */
export function ListRow({
  id,
  name,
  number,
  detail,
  aside,
  error,
  move,
  onOpen,
}: {
  id: string;
  name: string;
  number?: number;
  detail?: string;
  aside?: string;
  error?: string;
  /** Set while reordering. A missing direction is at that end already. */
  move?: { label: string; up?: () => void; down?: () => void };
  onOpen: () => void;
}) {
  const words: ReactNode = (
    <>
      {number !== undefined && <span className="w-4 shrink-0 text-[var(--mute)]">{number}</span>}
      <span className="min-w-0 flex-1">
        <span className={`line-clamp-2 break-words ${number !== undefined ? "font-semibold" : ""}`}>{name}</span>
        {detail && <span className="block truncate text-sm text-[var(--mute)]">{detail}</span>}
        {error && <span className={`block ${errorClass}`}>{error}</span>}
      </span>
      {aside && <span className="shrink-0 text-[var(--mute)]">{aside}</span>}
    </>
  );
  const row = "flex w-full items-center gap-3 py-2 text-left text-base";
  const height = number !== undefined ? "min-h-15" : "min-h-12";

  return (
    <li className="border-b border-[var(--rule)]">
      {move ? (
        <div className={`${row} ${height}`}>
          {words}
          <span className="-mr-2.5 flex shrink-0">
            {(["up", "down"] as const).map((dir) => (
              <button
                key={dir}
                id={`${id}-${dir}`}
                type="button"
                disabled={!move[dir]}
                onClick={move[dir]}
                aria-label={`Move ${move.label} ${dir}`}
                className={`${smallButton} capitalize`}
              >
                {dir}
              </button>
            ))}
          </span>
        </div>
      ) : (
        <button
          id={id}
          type="button"
          onClick={onOpen}
          className={`${row} ${height} hover:bg-[var(--wash)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]`}
        >
          {words}
          <ChevronRight aria-hidden size={18} className="shrink-0 text-[var(--mute)]" />
        </button>
      )}
    </li>
  );
}
