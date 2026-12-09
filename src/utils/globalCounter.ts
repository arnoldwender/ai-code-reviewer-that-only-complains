/* Global complaint counter — seeded by date, increments randomly to simulate worldwide usage */
import {
  COMPLAINTS_COUNT_KEY,
  SESSION_COUNT_KEY,
  loadNonNegativeInt,
  saveNonNegativeInt,
} from './storage';

/* Deterministic seed based on days since epoch — gives a believable base count */
function getDateSeed(): number {
  const daysSinceEpoch = Math.floor(Date.now() / 86400000);
  /* Start at ~2.4 million, grow ~1200-2800 per day */
  return 2_417_832 + (daysSinceEpoch - 20000) * 1847;
}

/* Get a random increment per session action (simulates other "users") */
function getRandomIncrement(): number {
  return Math.floor(Math.random() * 7) + 3;
}

export function getGlobalCount(): number {
  const base = getDateSeed();
  const stored = loadNonNegativeInt(COMPLAINTS_COUNT_KEY);
  return base + stored;
}

export function incrementGlobalCount(): number {
  const current = loadNonNegativeInt(COMPLAINTS_COUNT_KEY);
  const increment = getRandomIncrement();
  const next = current + increment;
  saveNonNegativeInt(COMPLAINTS_COUNT_KEY, next);

  /* Also track session count for achievements */
  const session = loadNonNegativeInt(SESSION_COUNT_KEY);
  saveNonNegativeInt(SESSION_COUNT_KEY, session + 1);

  return getDateSeed() + next;
}

export function getSessionReviewCount(): number {
  return loadNonNegativeInt(SESSION_COUNT_KEY);
}
