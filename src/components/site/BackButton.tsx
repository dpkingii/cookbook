"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ring } from "./focus";

/** Not in TypeScript's DOM types yet. It only counts pages of this site, unlike `history.length`. */
declare global {
  interface Window {
    navigation?: { canGoBack: boolean };
  }
}

/** Goes to the page before this one if it was in the app, and to Home otherwise. */
export function BackButton() {
  const router = useRouter();
  return (
    <Link
      href="/"
      aria-label="Back"
      onNavigate={(event) => {
        if (!window.navigation?.canGoBack) return;
        event.preventDefault();
        router.back();
      }}
      className={`absolute left-4 top-4 grid size-11 place-items-center rounded-full bg-white ${ring}`}
    >
      <ChevronLeft aria-hidden size={22} strokeWidth={1.75} />
    </Link>
  );
}
