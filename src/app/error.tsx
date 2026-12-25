"use client";

import Link from "next/link";
import { AppShell } from "@/components/site/AppShell";
import { buttonGhost, buttonPrimary, pageTitle } from "@/components/ui/styles";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <AppShell reading>
      <h1 className={pageTitle}>That page did not load.</h1>
      <p className="mt-2 max-w-md text-base text-[var(--mute)]">
        A cook in progress is saved on this device, so nothing you were doing is lost.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={buttonPrimary}>
          Try again
        </button>
        <Link href="/" className={buttonGhost}>
          Back to recipes
        </Link>
      </div>
    </AppShell>
  );
}
