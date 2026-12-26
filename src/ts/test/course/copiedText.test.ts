import { describe, expect, it } from 'vitest';
import { copiedRuns, similarSentences } from '../../main/course/compose/copiedText';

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

describe('similarSentences', () => {
  const manual = {
    name: 'manual',
    text: [
      'Check the tyres for cuts and bulges before every trip.',
      'Never leave a vehicle on a hill without chocks under the wheels.',
      'Water in the tank can freeze in cold weather and block the valve.',
      'Unrelated sentence about something else entirely here today.',
    ].join(' '),
  };

  it('lists each of our sentences with the closest source sentence, most alike first', () => {
    const found = similarSentences(
      ['Look at the tyres for cuts and bulges before each trip. Chocks go under the wheels on any hill.'],
      [manual],
    );
    expect(found.map((f) => f.theirs)).toEqual([
      'Check the tyres for cuts and bulges before every trip.',
      'Never leave a vehicle on a hill without chocks under the wheels.',
    ]);
    expect(found[0].ours).toBe('Look at the tyres for cuts and bulges before each trip.');
    expect(found[0].source).toBe('manual');
    expect(found[0].score).toBeGreaterThan(found[1].score);
  });

  it('leaves out sentences that share nothing worth reporting', () => {
    expect(similarSentences(['A horse grazes quietly in the meadow all afternoon.'], [manual])).toEqual([]);
  });

  it('skips short sentences and splits text on line breaks', () => {
    const found = similarSentences(['Tyres.\nCheck the tyres for cuts and bulges before every trip'], [manual]);
    expect(found).toHaveLength(1);
    expect(found[0].score).toBeCloseTo(1);
  });

  it('stops at the number asked for', () => {
    const found = similarSentences(
      ['Check the tyres for cuts and bulges before every trip. Never leave a vehicle on a hill without chocks.'],
      [manual],
      { top: 1 },
    );
    expect(found).toHaveLength(1);
  });
});
