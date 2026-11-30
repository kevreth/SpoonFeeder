import type { SlideInterface } from '../slide/slideInterface';
import { REVIEWABLE_TYPES } from './reviewTypes';
import { VOCAB_KEY_PREFIX } from './scheduleLadder';

export function vocabKey(term: string): string {
  return `${VOCAB_KEY_PREFIX}${term}`;
}

/**
 * Schedule key for a slide, or null when it is never scheduled.
 * Review-synthesised vocab `mc` slides carry `_vocabReview` and use the
 * namespaced term key. Raw `vocab` list slides are expanded per term elsewhere.
 */
export function scheduleKeyFor(slide: SlideInterface): string | null {
  if (!slide.txt) return null;
  if ((slide as unknown as Record<string, unknown>)['_vocabReview'] === true) {
    return vocabKey(slide.txt);
  }
  if (slide.type === 'vocab') return null;
  return REVIEWABLE_TYPES.has(slide.type) ? slide.txt : null;
}

export interface KeyIndex {
  /** Course exercises by key (first occurrence wins). */
  exercises: Map<string, SlideInterface>;
  /** Vocab terms by key, with their owning vocab slide and definition. */
  vocab: Map<string, { slide: SlideInterface; term: string; def: string }>;
  /** Keys seen more than once. */
  duplicates: string[];
}

function vocabEntries(slide: SlideInterface): [string, string][] {
  const raw = slide.list as unknown;
  if (!raw) return [];
  const map = raw instanceof Map ? raw : new Map(Object.entries(raw as Record<string, string>));
  return Array.from(map.entries()) as [string, string][];
}

/** Index every schedulable exercise in a raw pool. Never throws. */
export function buildKeyIndex(pool: SlideInterface[]): KeyIndex {
  const exercises = new Map<string, SlideInterface>();
  const vocab: KeyIndex['vocab'] = new Map();
  const dupes = new Set<string>();
  for (const slide of pool) {
    if (slide.type === 'vocab') {
      const entries = vocabEntries(slide);
      if (entries.length < 4) continue; // too small to build distractors (review PRD)
      for (const [term, def] of entries) {
        const key = vocabKey(term);
        if (vocab.has(key)) dupes.add(key);
        else vocab.set(key, { slide, term, def });
      }
      continue;
    }
    const key = scheduleKeyFor(slide);
    if (key === null) continue;
    if (exercises.has(key)) dupes.add(key);
    else exercises.set(key, slide);
  }
  return { exercises, vocab, duplicates: [...dupes] };
}

export function liveKeys(index: KeyIndex): Set<string> {
  return new Set([...index.exercises.keys(), ...index.vocab.keys()]);
}
