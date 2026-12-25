import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/site/AppShell";
import { ring } from "@/components/site/focus";
import { LogoutButton } from "@/components/site/LogoutButton";
import { formatCompact, plural } from "@/components/stats/format";
import { EmptyState } from "@/components/stats/EmptyState";
import { StatTiles } from "@/components/stats/StatTiles";
import { WeekBoxes } from "@/components/stats/WeekBoxes";
import { thisWeek } from "@/components/stats/week";
import { buttonGhost, buttonPrimary, heading, pageTitle } from "@/components/ui/styles";
import { getViewer } from "@/lib/auth/viewer";
import { photoUrl } from "@/lib/photos/client";
import { TECHNIQUES } from "@/lib/recipe/types";
import { listSessions, toFinished } from "@/lib/sessions/queries";
import { techniqueCounts, totals, weeklyStreak } from "@/lib/stats";
import { viewerTimeZone } from "@/lib/stats/viewer-time-zone";

export const metadata = { title: "Profile" };

const LINKS = [
  {
    href: "/history",
    name: "History",
    note: "Every cook, with the time each step took.",
  },
  { href: "/skills", name: "Skills", note: "Techniques, cuisines and pace." },
  {
    href: "/my",
    name: "My recipes",
    note: "Recipes you added, and your favourites.",
  },
  {
    href: "/recipes/new",
    name: "New recipe",
    note: "Paste a recipe or a link to cook it step by step.",
  },
];

export default async function ProfilePage() {
  const viewer = await getViewer();
  const entries = viewer ? await listSessions(viewer.id) : [];
  const finished = entries.map(toFinished).filter((s) => s !== null);
  const now = new Date();
  const tz = await viewerTimeZone();
  const streak = weeklyStreak(finished, now, tz).current;
  const week = thisWeek(finished, now, tz);
  const tried = techniqueCounts(finished).filter((t) => t.count > 0).length;
  const days = week.cooked.filter(Boolean).length;
  const member = viewer && !viewer.isGuest ? viewer : null;
  const plates = entries
    .filter((e) => e.finishedAt && e.photoVersion !== null)
    .sort((a, b) => b.finishedAt!.getTime() - a.finishedAt!.getTime())
    .slice(0, 6);

  return (
    <AppShell>
      <p className="label">Profile</p>
      <h1 className={`${pageTitle} mt-1`}>
        {member ? (member.name ?? member.email) : "Guest"}
      </h1>

      {finished.length === 0 ? (
        <EmptyState title="Nothing cooked yet">
          Finish a recipe and your streak, your week, the dishes you have cooked and the techniques you have tried show up here.
        </EmptyState>
      ) : (
        <div className="mt-5">
          <StatTiles
            tiles={[
              { label: "Streak", value: String(streak), unit: streak === 1 ? "week" : "weeks" },
              { label: "This week", value: formatCompact(week.seconds) },
              { label: "Dishes", value: String(totals(finished).recipes) },
              { label: "Techniques", value: String(tried), unit: `of ${TECHNIQUES.length}` },
            ]}
          />
        </div>
      )}

      {plates.length > 0 && (
        <section aria-labelledby="plates" className="mt-10">
          <h2 id="plates" className={heading}>
            Your plates
          </h2>
          <ul className="mt-3 grid grid-cols-3 gap-3 sm:gap-4 lg:grid-cols-6">
            {plates.map((e) => (
              <li key={e.id}>
                <Link href={`/history/${e.id}`} className={`block overflow-hidden rounded-[16px] ${ring}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by our own route */}
                  <img
                    src={photoUrl(e.id, e.photoVersion!)}
                    alt={e.recipe.title}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="lg:mt-12 lg:grid lg:grid-cols-2 lg:content-start lg:gap-x-16">
        {finished.length > 0 && (
          <section aria-labelledby="week" className="mt-10 lg:col-start-1 lg:mt-0">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="week" className={heading}>
                This week
              </h2>
              <p className="text-sm text-[var(--mute)]">Days cooked: {days} of 7</p>
            </div>
            <div className="mt-3">
              <WeekBoxes cooked={week.cooked} today={week.today} />
            </div>
          </section>
        )}

        <nav
          aria-label="More"
          className="mt-10 border-t border-[var(--rule)] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:self-start"
        >
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`group flex min-h-16 items-center justify-between gap-4 border-b border-[var(--rule)] py-3 ${ring}`}
            >
              <span>
                <span className="block text-base font-semibold group-hover:underline group-hover:decoration-[var(--rule)] group-hover:underline-offset-4">
                  {l.name}
                </span>
                <span className="block text-sm text-[var(--mute)]">{l.note}</span>
              </span>
              <ChevronRight aria-hidden size={18} className="shrink-0 text-[var(--mute)]" />
            </Link>
          ))}
        </nav>

        <section aria-labelledby="account" className={`mt-10 lg:col-start-1 ${finished.length === 0 ? "lg:mt-0" : ""}`}>
          <h2 id="account" className={heading}>
            Account
          </h2>
          {member ? (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
              <p className="min-w-0 truncate text-base">{member.email}</p>
              <LogoutButton />
            </div>
          ) : (
            <>
              <p className="mt-1 max-w-md text-base text-[var(--mute)]">
                {finished.length > 0
                  ? `Your ${plural(finished.length, "cook")} ${finished.length === 1 ? "is" : "are"} kept`
                  : "Your progress is kept"}{" "}
                on this device until you sign up. Sign up to keep it on every device and to save your own recipes.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/signup" className={finished.length === 0 ? buttonGhost : buttonPrimary}>
                  Sign up
                </Link>
                <Link href="/login" className={buttonGhost}>
                  Log in
                </Link>
              </div>
            </>
          )}
        </section>
      </div>
    </AppShell>
  );
}
