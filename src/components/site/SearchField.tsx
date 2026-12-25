import { Search } from "lucide-react";
import Form from "next/form";
import { plural } from "@/components/stats/format";
import { input } from "@/components/ui/styles";

export function SearchField({ count, defaultValue }: { count: number; defaultValue?: string }) {
  return (
    <Form action="/recipes" role="search" className="relative">
      <Search aria-hidden size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--mute)]" />
      <input
        key={defaultValue}
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={`Search ${plural(count, "recipe")}`}
        aria-label="Search recipes or ingredients"
        autoComplete="off"
        enterKeyHint="search"
        className={`${input} min-h-[52px] !pl-12`}
      />
    </Form>
  );
}
