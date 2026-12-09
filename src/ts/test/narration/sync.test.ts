import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_SETTINGS,
  createClipBackend,
  parseSettings,
  syncPhrase,
  type VoiceManifest,
} from '../../main/narration';

const word = (n: number): Array<[number, number, number, number]> =>
  Array.from({ length: n }, (_, i) => [i, i + 1, i, i + 1]);

describe('highlight timing setting', () => {
  it('defaults to 0.15 s and keeps a stored value within half a second', () => {
    expect(DEFAULT_SETTINGS.highlightLead).toBe(0.15);
    expect(parseSettings('{"highlightLead":-0.2}').highlightLead).toBe(-0.2);
    expect(parseSettings('{"highlightLead":3}').highlightLead).toBe(0.15);
  });
});

describe('clip player lead', () => {
  afterEach(() => vi.useRealTimers());

  it('marks a word that much before the clip reaches it, in real seconds', async () => {
    vi.useFakeTimers();
    const player = { playbackRate: 1, currentTime: 0, onended: null as null | (() => void), onerror: null, play: () => Promise.resolve(), pause: () => undefined };
    const manifest: VoiceManifest = { clips: { Bang: 'a.mp3' }, words: { Bang: [[0, 4, 1, 2]] } };
    const b = createClipBackend(null, () => 'x', () => Promise.resolve(manifest), () => player);
    const seen: number[] = [];
    const p = b.speak({ text: 'Bang', role: 'text', start: 0, end: 4 }, { voice: '', speed: 2, lead: 0.2, onWord: (f) => seen.push(f) });
    await vi.advanceTimersByTimeAsync(50);
    player.currentTime = 0.5;
    await vi.advanceTimersByTimeAsync(40);
    expect(seen).toEqual([]);
    player.currentTime = 0.61; // 1 s minus 0.2 s at double speed
    await vi.advanceTimersByTimeAsync(40);
    expect(seen).toEqual([0]);
    player.onended?.();
    await p;
  });
});

describe('syncPhrase', () => {
  it('picks a timed phrase of five to ten words', () => {
    const m: VoiceManifest = { clips: { short: 'a', good: 'b' }, words: { short: word(2), good: word(6) } };
    expect(syncPhrase(m)).toBe('good');
  });
  it('is null without word timings', () => {
    expect(syncPhrase({ clips: { a: 'a' } })).toBeNull();
  });
});
