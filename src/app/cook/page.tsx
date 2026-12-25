import { redirect } from "next/navigation";

/** Cook was a tab of its own; its links and bookmarks still arrive here. */
export default async function OldCookPage({ searchParams }: PageProps<"/cook">) {
  const { q } = await searchParams;
  const query = Array.isArray(q) ? q[0] : q;
  redirect(query ? `/recipes?${new URLSearchParams({ q: query })}` : "/");
}
