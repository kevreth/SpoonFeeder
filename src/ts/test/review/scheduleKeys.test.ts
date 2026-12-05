import { describe, it, expect } from 'vitest';
import { buildKeyIndex, scheduleKeyFor, vocabKey, liveKeys } from '../../main/review/scheduleKeys';
import type { SlideInterface } from '../../main/slide/slideInterface';

function slide(type: string, txt: string, extra: Record<string, unknown> = {}): SlideInterface {
  return { type, txt, list: {}, ...extra } as unknown as SlideInterface;
}
const vocab = (n: number) =>
  slide('vocab', 'v', { list: Object.fromEntries(Array.from({ length: n }, (_, i) => [`t${i}`, `d${i}`])) });

describe('scheduleKeyFor', () => {
  it.each(['mc', 'ma', 'gap', 'label', 'sort', 'bool', 'select'])('uses txt for %s', (t) => {
    expect(scheduleKeyFor(slide(t, 'Q'))).toBe('Q');
  });
  it.each(['imap', 'info', 'ema', 'bins', 'cloze-drop', 'matrix-mc', 'bowtie', 'cluster'])(
    'excludes %s',
    (t) => expect(scheduleKeyFor(slide(t, 'Q'))).toBeNull(),
  );
  it('namespaces synthesised vocab mc slides', () => {
    expect(scheduleKeyFor(slide('mc', 'term', { _vocabReview: true }))).toBe('vocab:term');
  });
  it('raw vocab slides have no key of their own', () => {
    expect(scheduleKeyFor(vocab(5))).toBeNull();
  });
  it('empty txt has no key', () => {
    expect(scheduleKeyFor(slide('mc', ''))).toBeNull();
  });
});

describe('buildKeyIndex', () => {
  it('indexes exercises and per-term vocab keys', () => {
    const idx = buildKeyIndex([slide('mc', 'A'), vocab(4), slide('info', 'I')]);
    expect([...liveKeys(idx)].sort()).toEqual(['A', vocabKey('t0'), vocabKey('t1'), vocabKey('t2'), vocabKey('t3')].sort());
    expect(idx.duplicates).toEqual([]);
  });
  it('skips vocab lists too small for distractors', () => {
    expect(buildKeyIndex([vocab(3)]).vocab.size).toBe(0);
  });
  it('duplicates share one entry (first wins) and are listed once', () => {
    const first = slide('mc', 'question', { ans: 'a' });
    const idx = buildKeyIndex([first, slide('mc', 'question'), slide('mc', 'question')]);
    expect(idx.exercises.size).toBe(1);
    expect(idx.exercises.get('question')).toBe(first);
    expect(idx.duplicates).toEqual(['question']);
  });
});
