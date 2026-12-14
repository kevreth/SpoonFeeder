import { describe, expect, it } from 'vitest';
import { copiedRuns } from '../../main/course/compose/copiedText';

const source = { name: 'manual', text: 'The quick brown fox jumps over the lazy dog, again and again.' };

describe('copiedRuns', () => {
  it('finds a run of eight shared words, ignoring case and punctuation', () => {
    expect(copiedRuns(['We say the QUICK brown fox jumps over the lazy cat'], [source])).toEqual([
      { run: 'the quick brown fox jumps over the lazy', source: 'manual' },
    ]);
  });
  it('allows seven', () => {
    expect(copiedRuns(['the quick brown fox jumps over the cat'], [source])).toEqual([]);
  });
  it('reports a longer copy once', () => {
    const [found, ...rest] = copiedRuns(['quick brown fox jumps over the lazy dog again and again'], [source]);
    expect(found.run).toBe('quick brown fox jumps over the lazy dog again and again');
    expect(rest).toEqual([]);
  });
  it('does not join words across two texts', () => {
    expect(copiedRuns(['the quick brown fox', 'jumps over the lazy dog'], [source])).toEqual([]);
  });
  it('takes the run length as a setting', () => {
    expect(copiedRuns(['quick brown fox'], [source], 3)).toHaveLength(1);
  });
});
