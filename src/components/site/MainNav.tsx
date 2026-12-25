"use client";

import { House, Plus, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const MAIN = [
  { href: "/", name: "Home", Icon: House },
  { href: "/recipes/new", name: "Add", Icon: Plus },
  { href: "/profile", name: "Profile", Icon: User },
];

const MORE = [
  { href: "/history", name: "History" },
  { href: "/skills", name: "Skills" },
  { href: "/my", name: "My recipes" },
];

const focus = "focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--ink)]";
const row = (here: boolean) =>
  `flex min-h-12 items-center gap-3 rounded-[12px] px-3 text-base ${focus} ${
    here ? "bg-[var(--tile)] font-semibold" : "hover:bg-[var(--wash)]"
  }`;

/** A bottom bar on phones and a side rail from laptop width up. Only one of the two is ever displayed. */
export function MainNav({ noBar = false }: { noBar?: boolean }) {
  const path = usePathname();
  const under = (href: string) => path === href || path.startsWith(`${href}/`);
  const isHere = (href: string) => (href === "/" ? path === "/" || (under("/recipes") && !under("/recipes/new")) : under(href));
  // The bar has no room for the pages in MORE, which are reached from Profile.
  const isTab = (href: string) => isHere(href) || (href === "/profile" && MORE.some((page) => under(page.href)));
  const current = (here: boolean) => (here ? ("page" as const) : undefined);

  return (
    <>
      {!noBar && (
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--rule)] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <div className="mx-auto grid max-w-xl grid-cols-3 px-2 py-1">
            {MAIN.map(({ href, name, Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={current(isTab(href))}
                className={`grid min-h-14 place-items-center content-center gap-1 rounded-[12px] text-xs font-semibold ${focus} ${
                  isTab(href) ? "text-[var(--live)]" : "text-[var(--mute)]"
                }`}
              >
                <Icon aria-hidden size={22} strokeWidth={1.75} />
                {name}
              </Link>
            ))}
          </div>
        </nav>
      )}

      <nav
        aria-label="Main"
        className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-[var(--rule)] bg-white px-5 pb-6 pt-7 text-[var(--ink)] lg:flex"
      >
        <Link href="/" className={`flex min-h-11 items-center px-3 text-2xl font-bold tracking-[-0.02em] ${focus}`}>
          Cookbook
        </Link>
        <ul className="mt-6">
          {MAIN.map(({ href, name, Icon }) => (
            <li key={href}>
              <Link href={href} aria-current={current(isHere(href))} className={row(isHere(href))}>
                <Icon aria-hidden size={20} strokeWidth={1.75} className={isHere(href) ? "text-[var(--live)]" : ""} />
                {name}
              </Link>
            </li>
          ))}
        </ul>
        <ul className="mt-6 border-t border-[var(--rule)] pt-6">
          {MORE.map(({ href, name }) => (
            <li key={href}>
              <Link href={href} aria-current={current(isHere(href))} className={row(isHere(href))}>
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
