import { afterEach, describe, expect, it, vi } from 'vitest';
import { createClipBackend, markWord, readAlongTarget, WORD_HIGHLIGHT_NAME } from '../../main/narration';

describe('word read-along', () => {
  afterEach(() => vi.useRealTimers());

  it('reports each word once as the clip plays', async () => {
    vi.useFakeTimers();
    const player = { playbackRate: 1, currentTime: 0, onended: null as null | (() => void), onerror: null, play: () => Promise.resolve(), pause: () => undefined };
    const manifest = { clips: { 'Big bang.': 'a.mp3' }, words: { 'Big bang.': [[0, 3, 0.1, 0.4], [4, 9, 0.5, 0.9]] as Array<[number, number, number, number]> } };
    const b = createClipBackend(null, () => 'x', () => Promise.resolve(manifest), () => player);
    const seen: number[][] = [];
    const p = b.speak({ text: 'Big bang.', role: 'text', start: 0, end: 9 }, { voice: '', speed: 1, onWord: (f, t) => seen.push([f, t]) });
    await vi.advanceTimersByTimeAsync(50);
    for (const time of [0.2, 0.3, 0.6]) {
      player.currentTime = time;
      await vi.advanceTimersByTimeAsync(40);
    }
    player.onended?.();
    await p;
    expect(seen).toEqual([[0, 3], [4, 9]]);
  });

  it('marks the word inside its sentence', () => {
    const root = document.createElement('div');
    root.innerHTML = '<p>One. The <b>Big</b> bang.</p>';
    const set = vi.fn();
    const Mark = vi.fn(function (this: { r: Range }, r: Range) {
      this.r = r;
    });
    expect(markWord(root, 'The Big bang.', 4, 7, { set, delete: vi.fn() }, Mark as never)).toBe(true);
    expect(set.mock.calls[0]?.[0]).toBe(WORD_HIGHLIGHT_NAME);
    expect((set.mock.calls[0]?.[1] as { r: Range }).r.toString()).toBe('Big');
    expect(markWord(root, 'Absent.', 0, 2, { set, delete: vi.fn() }, Mark as never)).toBe(false);
  });
});

describe('read-along on answer choices', () => {
  const seg = (text: string, role: 'text' | 'option' | 'verdict') => ({ text, role, start: -1, end: -1 });

  it('targets the answer button for an option and the card for the question', () => {
    const surface = document.createElement('div');
    surface.innerHTML = '<p>Q?</p><button class="sf-option">red</button><button class="sf-option">blue</button>';
    expect(readAlongTarget(surface, seg('2. blue', 'option'))).toEqual({ root: surface.querySelectorAll('button')[1], text: 'blue' });
    expect(readAlongTarget(surface, seg('Q?', 'text'))?.root).toBe(surface);
    expect(readAlongTarget(surface, seg('3. none', 'option'))).toBeNull();
    expect(readAlongTarget(surface, seg('Correct.', 'verdict'))).toBeNull();
  });
});
