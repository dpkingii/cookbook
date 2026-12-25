/** Stops a script that writes recipes unless DATABASE_URL is on this machine. */
export function requireLocalDatabase() {
  const url = URL.parse(process.env.DATABASE_URL ?? "");
  // Postgres lets a `host` parameter overrule the address.
  if (url && ["localhost", "127.0.0.1"].includes(url.hostname) && !url.searchParams.has("host")) return;
  console.error("Refusing to run: DATABASE_URL must point at localhost or 127.0.0.1.");
  process.exit(1);
}
