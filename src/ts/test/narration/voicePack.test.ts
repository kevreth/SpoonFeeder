import { describe, expect, it, vi } from 'vitest';
import {
  collectUtterances,
  createClipBackend,
  pronounce,
  toSegments,
  type Segment,
  type SpeechBackend,
} from '../../main/narration';

const seg = (text: string, role: Segment['role'] = 'text'): Segment => ({ text, role, start: 0, end: 0 });
const opts = { voice: '', speed: 1.5 };

describe('sentence splitting keeps decimals whole', () => {
  it('does not split 13.8 Ga', () => {
    expect(toSegments('It began 13.8 Ga. Then 4.6 Ga.').map((s) => s.text)).toEqual([
      'It began 13.8 Ga.',
      'Then 4.6 Ga.',
    ]);
  });
});

describe('pronounce', () => {
  it.each([
    ['the Big Bang 13.8 Ga;', 'the Big Bang 13.8 billion years ago;'],
    ['started 600Ma, and', 'started 600 million years ago, and'],
    ['for atoms to form, 380 ka;', 'for atoms to form, 380 thousand years ago;'],
    ['began 200 Ma after the Big Bang', 'began 200 million years after the Big Bang'],
    ['ka: One thousand years ago', 'K a: One thousand years ago'],
    ['the (1) era', 'the blank era'],
    ['Unit 1:. Time', 'Unit 1. Time'],
    ['2.', 'Two.'],
    ['Are ka, Ma, and Ga units?', 'Are K a, M a, and G a units?'],
    ['8Ka', '8 K a'],
  ])('%s', (written, spoken) => expect(pronounce(written)).toBe(spoken));
});

describe('collectUtterances', () => {
  it('lists each clip once: stems, options, numbers, explanations and prompts', () => {
    const out = collectUtterances([
      { type: 'mc', txt: 'Pick one.', o: ['red', 'blue'], exp: 'Red is right.' },
      { type: 'info', txt: 'Pick one.' },
    ]);
    expect(out).toEqual(
      expect.arrayContaining(['Pick one.', '1.', '2.', 'red', 'blue', 'Red is right.', 'Correct.', 'Incorrect.', 'Press Continue to go on.']),
    );
    expect(new Set(out).size).toBe(out.length);
  });
});

function fakeAudio(played: Array<{ src: string; rate: number }>, auto = true) {
  return (src: string) => {
    const a = {
      playbackRate: 1,
      onended: null as null | (() => void),
      onerror: null as null | (() => void),
      play: vi.fn(() => {
        played.push({ src, rate: a.playbackRate });
        if (auto) queueMicrotask(() => a.onended?.());
        return Promise.resolve();
      }),
      pause: vi.fn(),
    };
    return a;
  };
}
const fallback = (): SpeechBackend => ({
  speak: vi.fn(() => Promise.resolve()),
  pause: vi.fn(),
  resume: vi.fn(),
  cancel: vi.fn(),
});
const manifest = { clips: { 'Hello.': 'a.mp3', '1.': 'one.mp3', red: 'r.mp3' } };

describe('clip backend', () => {
  it('plays the clip at the learner speed and loads the manifest once', async () => {
    const played: Array<{ src: string; rate: number }> = [];
    const load = vi.fn(() => Promise.resolve(manifest));
    const b = createClipBackend(fallback(), () => 'history', load, fakeAudio(played));
    await b.speak(seg('Hello.'), opts);
    await b.speak(seg('1. red', 'option'), opts);
    expect(played.map((p) => p.src)).toEqual(['voice-packs/history/a.mp3', 'voice-packs/history/one.mp3', 'voice-packs/history/r.mp3']);
    expect(played[0]?.rate).toBe(1.5);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('falls back for a missing clip or a missing pack', async () => {
    const a = fallback();
    await createClipBackend(a, () => 'x', () => Promise.resolve(manifest), fakeAudio([])).speak(seg('Other.'), opts);
    const c = fallback();
    await createClipBackend(c, () => 'x', () => Promise.reject(new Error('404')), fakeAudio([])).speak(seg('Hello.'), opts);
    expect(a.speak).toHaveBeenCalled();
    expect(c.speak).toHaveBeenCalled();
  });

  it('falls back when playback fails, and is silent with no fallback', async () => {
    const f = fallback();
    const broken = () => ({ playbackRate: 1, onended: null, onerror: null, play: () => Promise.reject(new Error('no')), pause: () => undefined });
    await createClipBackend(f, () => 'x', () => Promise.resolve(manifest), broken).speak(seg('Hello.'), opts);
    expect(f.speak).toHaveBeenCalled();
    await createClipBackend(null, () => 'x', () => Promise.resolve(manifest), broken).speak(seg('Other.'), opts);
  });

  it('cancel stops the clip and settles the promise; cancel while loading plays nothing', async () => {
    const played: Array<{ src: string; rate: number }> = [];
    const b = createClipBackend(fallback(), () => 'x', () => Promise.resolve(manifest), fakeAudio(played, false));
    const p = b.speak(seg('Hello.'), opts);
    await new Promise((r) => setTimeout(r, 0));
    b.pause();
    b.resume();
    b.cancel();
    await p;
    const q = b.speak(seg('Hello.'), opts);
    b.cancel();
    await q;
    expect(played.length).toBe(2); // first play, then its resume
  });
});
