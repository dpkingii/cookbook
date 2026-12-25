import Link from "next/link";
import { AppShell } from "@/components/site/AppShell";
import { buttonPrimary, pageTitle } from "@/components/ui/styles";

export default function NotFound() {
  return (
    <AppShell reading>
      <h1 className={pageTitle}>That page is not here.</h1>
      <p className="mt-2 max-w-md text-base text-[var(--mute)]">
        The recipe may have been removed, or the link is mistyped.
      </p>
      <Link href="/" className={`${buttonPrimary} mt-6`}>
        Back to all recipes
      </Link>
    </AppShell>
  );
}
