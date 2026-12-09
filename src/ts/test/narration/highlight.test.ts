import { existsSync, readFileSync } from 'fs';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import { process } from '../../main/course/courseFileProcessor';
import { JsonProcessor } from '../../main/course/courseData/jsonProcessor';
import type { Course, SlideInterface } from '../../main/course/index';
import { HIGHLIGHT_NAME, Narrator, findSentenceRange, markSentence, spokenForm, toSegments } from '../../main/narration';
import { DEFAULT_SETTINGS, type Segment, type SpeechBackend } from '../../main/narration';

function root(html: string): HTMLElement {
  const d = document.createElement('div');
  d.innerHTML = html;
  document.body.appendChild(d);
  return d;
}

describe('findSentenceRange', () => {
  it('finds a sentence across inline markup', () => {
    const r = findSentenceRange(root('<p>First one. Second <b>bold</b> part.</p>'), 'Second bold part.');
    expect(r?.toString()).toBe('Second bold part');
  });
  it('treats a line break as a space, as on unit, lesson and module titles', () => {
    const el = root('<div>Unit 1:<br>Deep Time</div>');
    const seg = toSegments('Unit 1:<br>Deep Time')[0] as Segment;
    expect(findSentenceRange(el, seg.text)?.toString()).toBe('Unit 1:Deep Time');
  });
  it('skips code, tables and marked spans', () => {
    const el = root('<p>Before</p><pre>secret code</pre><p>After</p>');
    expect(findSentenceRange(el, 'secret code')).toBeNull();
    expect(findSentenceRange(el, 'After')?.toString()).toBe('After');
  });
  it('returns null for text that is not displayed verbatim', () => {
    expect(findSentenceRange(root('<p>Hello</p>'), 'Goodbye.')).toBeNull();
    expect(findSentenceRange(root('<p>Hello</p>'), '   ')).toBeNull();
  });
});

describe('markSentence', () => {
  const make = () => {
    const calls: string[] = [];
    const reg = { set: (n: string) => calls.push(`set:${n}`), delete: (n: string) => calls.push(`delete:${n}`) };
    class H {
      constructor(public r: Range) {}
    }
    return { calls, reg, H: H as never };
  };
  it('sets a highlight for a displayed sentence and clears on null', () => {
    const { calls, reg, H } = make();
    const el = root('<p>Read this.</p>');
    expect(markSentence(el, 'Read this.', reg, H)).toBe(true);
    expect(markSentence(el, null, reg, H)).toBe(false);
    const clear = [`delete:${HIGHLIGHT_NAME}`, 'delete:sf-read-word'];
    expect(calls).toEqual([...clear, `set:${HIGHLIGHT_NAME}`, ...clear]);
  });
  it('does nothing where the API is missing', () => {
    expect(markSentence(root('<p>x</p>'), 'x', undefined, undefined)).toBe(false);
  });
  it('clears but marks nothing when the sentence is not found', () => {
    const { reg, H } = make();
    expect(markSentence(root('<p>x</p>'), 'zzz', reg, H)).toBe(false);
  });
});

describe('Narrator.onSegment', () => {
  it('reports each segment and null at the end', async () => {
    const b: SpeechBackend = { speak: () => Promise.resolve(), pause() {}, resume() {}, cancel() {} };
    const n = new Narrator(b, () => ({ ...DEFAULT_SETTINGS, audioOn: true, startDelay: 0 }));
    const seen: Array<string | null> = [];
    n.onSegment((s: Segment | null) => seen.push(s?.text ?? null));
    await n.onSlide({ type: 'info', txt: 'One. Two.' });
    expect(seen).toEqual(['One.', 'Two.', null]);
  });
});

// Real slide text from shipped courses (PRD-018 T-410).
describe.each(['test', 'history', 'bash'])('segments from the %s course', (name) => {
  const file = `src/courses/${name}/course.yml`;
  it('produces clean spoken text for every slide', { timeout: 30_000 }, () => {
    expect(existsSync(file)).toBe(true);
    const data = load(readFileSync(file, 'utf8')) as Course;
    const slides = process(data, new JsonProcessor(), new Array<SlideInterface>());
    let spoken = 0;
    for (const s of slides) {
      const segs = spokenForm(s);
      for (const g of segs) {
        expect(g.text).not.toMatch(/<\/?(p|div|span|b|i|em|strong|a|ul|ol|li|br|pre|code|table|tr|td|th|img|h[1-6])\b[^>]*>/i);
        expect(g.text.trim()).not.toBe('');
      }
      if (segs.length) spoken++;
      toSegments(s.exp ?? '', 'explanation');
    }
    expect(spoken).toBeGreaterThan(0);
  });
});
