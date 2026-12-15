// Every exercise carries its explanation and reference to the screen (CTX-002).
import { describe, expect, it } from 'vitest';
import { BOOL, GAP, SORT } from '../../../../main/slidetype/index';
import type { SlideInterface } from '../../../../main/slide/slideInterface';

describe.each([
  ['bool', BOOL, { ans: 'yes' }],
  ['gap', GAP, { ans: ['a'] }],
  ['sort', SORT, { ans: ['a', 'b'] }],
])('%s', (_name, make, props) => {
  it('keeps exp and ref', () => {
    const slide = make() as SlideInterface & { setProperties(p: unknown): void };
    slide.setProperties({ txt: 'q (1)', exp: 'because', ref: 'where', isExercise: true, ...props });
    expect(slide.exp).toContain('because');
    expect(slide.ref).toContain('where');
  });

  it('accepts exp and ref left empty in the YAML', () => {
    const slide = make() as SlideInterface & { setProperties(p: unknown): void };
    slide.setProperties({ txt: 'q (1)', exp: null, ref: null, isExercise: true, ...props });
    expect(slide.exp).toBe('');
  });
});
