import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { quietButton } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

/** Adds a row to the list above it. */
export function AddButton({ id, onClick, children }: { id: string; onClick: () => void; children: ReactNode }) {
  return (
    <button id={id} type="button" onClick={onClick} className={cn(quietButton, "-ml-3 mt-1 font-semibold text-[var(--ink)]")}>
      <Plus aria-hidden size={20} strokeWidth={1.75} />
      {children}
    </button>
  );
}
