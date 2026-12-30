// The backup file: everything the app knows, without the Claude key and without recordings. Pure functions.
export type Backup = { app: 'dran'; version: 1; at: string; items: { key: string; json: string }[]; reviews: unknown[] };

export const makeBackup = (items: Backup['items'], reviews: unknown[], now: Date): string => JSON.stringify({ app: 'dran', version: 1, at: now.toISOString(), items, reviews } satisfies Backup);

/** Null when the file is not a complete backup of this app. */
export function readBackup(text: string): Backup | null {
  try {
    const b = JSON.parse(text) as Backup;
    if (b.app !== 'dran' || b.version !== 1 || !Array.isArray(b.items) || !Array.isArray(b.reviews)) return null;
    for (const i of b.items) { if (typeof i.key !== 'string' || typeof i.json !== 'string') return null; JSON.parse(i.json); }
    return new Set(b.items.map((i) => i.key)).size === b.items.length ? b : null;
  } catch { return null; }
}
