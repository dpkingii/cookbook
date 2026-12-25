import Link from "next/link";
import { buttonPrimary, heading } from "@/components/ui/styles";

export function EmptyState({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-8">
      <h2 className={heading}>{title}</h2>
      <p className="mt-1 max-w-md text-base text-[var(--mute)]">{children}</p>
      <Link href="/" className={`${buttonPrimary} mt-5`}>
        Pick a recipe
      </Link>
    </div>
  );
}
