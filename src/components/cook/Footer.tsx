import type { ReactNode } from "react";
import { wideColumn } from "./focus";

/** The bottom bar of the screens before and after the steps. */
export function Footer({ wide = false, children }: { wide?: boolean; children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 border-t border-[var(--rule)] bg-white">
      <div className={`mx-auto flex w-full max-w-xl flex-wrap items-center gap-3 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 ${wide ? wideColumn : ""}`}>
        {children}
      </div>
    </div>
  );
}
