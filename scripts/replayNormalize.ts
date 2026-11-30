/**
 * Normalisation for differential replay (ADR-015, ADR-027).
 *
 * Storage snapshots contain wall-clock values that differ on every run
 * (`ts`, `lastSeen`, `due`, review `date`). They are replaced with a fixed
 * placeholder before comparison so only structural changes surface.
 */
export const VOLATILE_KEYS: ReadonlySet<string> = new Set(['ts', 'lastSeen', 'due', 'date']);
export const VOLATILE_PLACEHOLDER = '<volatile>';

export interface StorageSnapshot {
  local: Record<string, string | null>;
  session: Record<string, string | null>;
}

function normalizeValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalizeValue);
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = VOLATILE_KEYS.has(k) ? VOLATILE_PLACEHOLDER : normalizeValue(v);
    }
    return out;
  }
  return value;
}

function normalizeEntry(raw: string | null): string | null {
  if (raw === null) return raw;
  try {
    return JSON.stringify(normalizeValue(JSON.parse(raw)));
  } catch {
    return raw;
  }
}

function normalizeArea(area: Record<string, string | null>): Record<string, string | null> {
  return Object.fromEntries(Object.entries(area).map(([k, v]) => [k, normalizeEntry(v)]));
}

export function normalizeSnapshot(snapshot: StorageSnapshot): StorageSnapshot {
  return { local: normalizeArea(snapshot.local), session: normalizeArea(snapshot.session) };
}
