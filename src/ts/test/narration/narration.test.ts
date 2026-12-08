import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  Narrator,
  audioNeeded,
  createWebSpeechBackend,
  effectiveSettings,
  htmlToSpoken,
  loadSettings,
  parseCourseType,
  parseSettings,
  saveSettings,
  spokenForm,
  toSegments,
  type LearnerSettings,
  type Segment,
  type SpeechBackend,
} from '../../main/narration';

class FakeBackend implements SpeechBackend {
  spoken: string[] = [];
  cancels = 0;
  pending: Array<() => void> = [];
  speak(seg: Segment): Promise<void> {
    this.spoken.push(seg.text);
    return new Promise((r) => this.pending.push(r));
  }
  finish() {
    this.pending.shift()?.();
  }
  pause() {}
  resume() {}
  cancel() {
    this.cancels++;
    this.pending.splice(0).forEach((r) => r());
  }
}
const on = (extra: Partial<LearnerSettings> = {}) => () => ({ ...DEFAULT_SETTINGS, audioOn: true, startDelay: 0, ...extra });
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('segments', () => {
  it('strips markup and splits sentences', () => {
    expect(toSegments('<p>One <b>two</b>.</p><p>Three!</p>').map((s) => s.text)).toEqual(['One two.', 'Three!']);
  });
  it('announces code, math and tables', () => {
    expect(htmlToSpoken('<p>See</p><pre><code>x=1</code></pre>')).toBe('See. code');
    expect(htmlToSpoken('Solve \\(x^2\\) now')).toBe('Solve formula now');
    expect(htmlToSpoken('<table><tr><td>a</td></tr></table>')).toBe('table');
  });
  it('uses an inline marker spoken form', () => {
    expect(htmlToSpoken('Say <span data-say="x squared">x²</span> aloud')).toBe('Say x squared aloud');
  });
  it('decodes entities and ignores scripts', () => {
    expect(htmlToSpoken('A &amp; B<script>evil()</script>')).toBe('A & B');
  });
  it('returns nothing for empty text', () => {
    expect(toSegments('')).toEqual([]);
  });
});

describe('spoken form', () => {
  it('reads stem then numbered options for mc', () => {
    const t = spokenForm({ type: 'mc', txt: '<p>Pick</p>', o: ['A', 'B'] }).map((s) => s.text);
    expect(t).toEqual(['Pick.', '1. A', '2. B']);
  });
  it('reads only the stem for types without discrete options', () => {
    expect(spokenForm({ type: 'sort', txt: 'Order these', o: ['x', 'y'] })).toHaveLength(1);
  });
  it('announces a gap blank', () => {
    expect(spokenForm({ type: 'gap', txt: 'The ____ is red' })[0]?.text).toBe('The blank is red');
  });
  it('names image options from the file', () => {
    expect(spokenForm({ type: 'mc', txt: 'Bus?', o: ['<img src="a/school-bus.png">'] })[1]?.text).toBe('1. school bus');
  });
  it('info slides have no options', () => {
    expect(spokenForm({ type: 'info', txt: 'Hello there.', o: ['z'] })).toHaveLength(1);
  });
});

describe('settings', () => {
  it('defaults to audio off and STANDARD', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS).toMatchObject({ audioOn: true, readAlong: 'WORD' });
  });
  it('rejects invalid stored values', () => {
    const s = parseSettings(JSON.stringify({ access: 'X', speed: 9, readAlong: 'Q', audioOn: 'y' }));
    expect(s).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('not json')).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('5')).toEqual(DEFAULT_SETTINGS);
  });
  it('persists', () => {
    const m = new Map<string, string>();
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    saveSettings(store, { ...DEFAULT_SETTINGS, audioOn: true, access: 'AUDIO', speed: 1.5 });
    expect(loadSettings(store)).toMatchObject({ audioOn: true, access: 'AUDIO', speed: 1.5 });
  });
  it('lets a course override everything but access', () => {
    const r = effectiveSettings(
      { ...DEFAULT_SETTINGS, access: 'AUDIO' },
      { audioOn: true, speed: 0.75, access: 'VISUAL' } as never,
    );
    expect(r).toMatchObject({ audioOn: true, speed: 0.75, access: 'AUDIO' });
  });
});

describe('course type', () => {
  it('defaults to ADULT, accepts known, names the course on unknown', () => {
    expect(parseCourseType(undefined, 'c')).toBe('ADULT');
    expect(parseCourseType('READING', 'c')).toBe('READING');
    expect(() => parseCourseType('KID', 'mycourse')).toThrow(/mycourse/);
  });
});

describe('audioNeeded (ADR-032)', () => {
  it('follows the table', () => {
    expect(audioNeeded('ADULT', 'STANDARD', false)).toBe(false);
    expect(audioNeeded('ADULT', 'STANDARD', true)).toBe(true);
    for (const t of ['CHILD', 'LANGUAGE', 'READING'] as const) expect(audioNeeded(t, 'STANDARD', false)).toBe(true);
    expect(audioNeeded('ADULT', 'AUDIO', false)).toBe(true);
    for (const t of ['ADULT', 'CHILD', 'LANGUAGE', 'READING'] as const) {
      expect(audioNeeded(t, 'VISUAL', true)).toBe(false);
      expect(audioNeeded(t, 'TACTILE', true)).toBe(false);
    }
  });
});

describe('Narrator', () => {
  it('speaks segments in order and returns to idle', async () => {
    const b = new FakeBackend();
    const n = new Narrator(b, on());
    const p = n.onSlide({ type: 'mc', txt: 'Q.', o: ['A'] });
    await tick();
    expect(n.getState()).toBe('speaking');
    b.finish();
    await tick();
    b.finish();
    await p;
    expect(b.spoken).toEqual(['Q.', '1. A']);
    expect(n.getState()).toBe('idle');
  });
  it('is silent when audio is off or no backend', async () => {
    const b = new FakeBackend();
    await new Narrator(b, () => ({ ...DEFAULT_SETTINGS, audioOn: false })).onSlide({ type: 'info', txt: 'Hi.' });
    await new Narrator(null, on()).onSlide({ type: 'info', txt: 'Hi.' });
    expect(b.spoken).toEqual([]);
  });
  it('cancel stops speech and later segments', async () => {
    const b = new FakeBackend();
    const n = new Narrator(b, on());
    const p = n.onSlide({ type: 'mc', txt: 'Q.', o: ['A'] });
    await tick();
    n.cancel();
    await p;
    expect(b.spoken).toEqual(['Q.']);
    expect(n.getState()).toBe('idle');
  });
  it('a new slide cancels the previous narration', async () => {
    const b = new FakeBackend();
    const n = new Narrator(b, on());
    void n.onSlide({ type: 'info', txt: 'One. Two.' });
    await tick();
    void n.onSlide({ type: 'info', txt: 'Next.' });
    await tick();
    expect(b.spoken).toEqual(['One.', 'Next.']);
  });
  it('reads the explanation only on a wrong answer for standard access', async () => {
    const slide = { type: 'mc', txt: 'Q', exp: 'Because.' };
    const b = new FakeBackend();
    const n = new Narrator(b, on());
    await n.onAnswer(slide, true);
    expect(b.spoken).toEqual([]);
    void n.onAnswer(slide, false);
    await tick();
    expect(b.spoken).toEqual(['Because.']);
  });
  it('AUDIO access hears verdict, explanation and prompt', async () => {
    const b = new FakeBackend();
    const n = new Narrator(b, on({ access: 'AUDIO' }));
    const p = n.onAnswer({ type: 'mc', txt: 'Q', exp: 'Because.' }, false);
    for (let i = 0; i < 3; i++) {
      await tick();
      b.finish();
    }
    await p;
    expect(b.spoken).toEqual(['Incorrect.', 'Because.', 'Press Continue to go on.']);
  });
  it('pause, resume and replay', async () => {
    const b = new FakeBackend();
    const n = new Narrator(b, on());
    void n.onSlide({ type: 'info', txt: 'Hi.' });
    await tick();
    n.pause();
    expect(n.getState()).toBe('paused');
    n.resume();
    expect(n.getState()).toBe('speaking');
    void n.replay();
    await tick();
    expect(b.spoken).toEqual(['Hi.', 'Hi.']);
  });
  it('survives a failing backend', async () => {
    const bad: SpeechBackend = { speak: () => Promise.reject(new Error('x')), pause() {}, resume() {}, cancel() {} };
    const n = new Narrator(bad, on());
    await n.onSlide({ type: 'info', txt: 'Hi.' });
    expect(n.getState()).toBe('idle');
  });
});

describe('web speech backend', () => {
  it('is null without speechSynthesis', () => {
    expect(createWebSpeechBackend(undefined, undefined)).toBeNull();
  });
  it('speaks through the engine and resolves on end', async () => {
    const spoken: Array<Record<string, unknown>> = [];
    const synth = {
      speak: (u: Record<string, unknown>) => {
        spoken.push(u);
        (u.onend as () => void)();
      },
      cancel() {},
      pause() {},
      resume() {},
      getVoices: () => [{ name: 'V', lang: 'en' }],
    };
    class U {
      constructor(public text: string) {}
    }
    const b = createWebSpeechBackend(synth, U as never)!;
    await b.speak({ text: 'Hi', role: 'text', start: 0, end: 2, lang: 'en' }, { voice: 'V', speed: 1.25 });
    expect(spoken[0]).toMatchObject({ text: 'Hi', rate: 1.25, lang: 'en' });
  });
});

import { courseOverrides, parseCourseOverrides } from '../../main/narration';
describe('course overrides', () => {
  it('reads valid keys and defaults to none', () => {
    expect(parseCourseOverrides(undefined, 'c')).toEqual({});
    expect(parseCourseOverrides({ audio_on: true, read_along: 'WORD', voice: 'V', speed: 1.5 }, 'c')).toEqual({
      audioOn: true,
      readAlong: 'WORD',
      voice: 'V',
      speed: 1.5,
    });
  });
  it('rejects access, unknown keys and bad values, naming the course', () => {
    for (const bad of [{ access: 'AUDIO' }, { loud: 1 }, { audio_on: 'yes' }, { read_along: 'X' }, { voice: 3 }, { speed: 9 }, 'x', []])
      expect(() => parseCourseOverrides(bad, 'mycourse')).toThrow(/mycourse/);
  });
  it('holds the current overrides', () => {
    courseOverrides.set({ speed: 2 });
    expect(courseOverrides.get()).toEqual({ speed: 2 });
    courseOverrides.set({});
  });
});

describe('audio follows ADR-032', () => {
  const slide = { type: 'info', txt: 'Hi.' };
  const spoken = async (settings: Partial<LearnerSettings>, type: 'ADULT' | 'CHILD') => {
    const b = new FakeBackend();
    const n = new Narrator(b, () => ({ ...DEFAULT_SETTINGS, startDelay: 0, ...settings }), () => type);
    void n.onSlide(slide);
    await tick();
    return b.spoken.length;
  };
  it('never speaks to VISUAL or TACTILE learners, even with audio on', async () => {
    expect(await spoken({ audioOn: true, access: 'VISUAL' }, 'CHILD')).toBe(0);
    expect(await spoken({ audioOn: true, access: 'TACTILE' }, 'ADULT')).toBe(0);
  });
  it('speaks to AUDIO learners and CHILD courses with audio off', async () => {
    expect(await spoken({ access: 'AUDIO' }, 'ADULT')).toBe(1);
    expect(await spoken({}, 'CHILD')).toBe(1);
  });
});
