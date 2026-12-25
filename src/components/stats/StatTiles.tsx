export interface Tile {
  label: string;
  value: string;
  unit?: string;
}

/** Four figures between hairlines: a 2x2 grid on phones, one row on laptops. */
export function StatTiles({ tiles }: { tiles: readonly Tile[] }) {
  return (
    <dl className="grid grid-cols-2 gap-y-5 border-y border-[var(--rule)] py-5 lg:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label}>
          <dt className="label">{t.label}</dt>
          <dd className="whitespace-nowrap text-2xl font-bold tracking-[-0.02em] tabular-nums">
            {t.value}
            {t.unit && <span className="ml-1.5 text-sm font-normal tracking-normal text-[var(--mute)]">{t.unit}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
