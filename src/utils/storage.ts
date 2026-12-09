export const UNLOCKED_KEY = 'acr-unlocked-achievements';
export const PERSONAS_USED_KEY = 'acr-personas-used';
export const COMPLAINTS_COUNT_KEY = 'acr-global-complaints';
export const SESSION_COUNT_KEY = 'acr-session-count';

export function parseStringArray(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const clean = parsed.filter(
      (item): item is string => typeof item === 'string' && item.trim().length > 0 && item.length <= 64
    );
    return Array.from(new Set(clean));
  } catch {
    return [];
  }
}

export function parseNonNegativeInt(raw: string | null): number {
  if (!raw) return 0;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

export function loadStringArray(key: string): string[] {
  try {
    return parseStringArray(localStorage.getItem(key));
  } catch {
    return [];
  }
}

export function saveStringArray(key: string, values: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(new Set(values))));
  } catch {
    /* noop */
  }
}

export function loadNonNegativeInt(key: string): number {
  try {
    return parseNonNegativeInt(localStorage.getItem(key));
  } catch {
    return 0;
  }
}

export function saveNonNegativeInt(key: string, value: number): void {
  try {
    localStorage.setItem(key, String(Math.max(0, Math.floor(value))));
  } catch {
    /* noop */
  }
}
