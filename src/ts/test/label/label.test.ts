import { afterEach, describe, expect, it } from 'vitest';
import { RANDOM } from '../../main/dataaccess/webstorage/webStorage';
import { evaluateAnswer } from '../../main/quiz/evaluateAnswer';
import { getInstance } from '../../main/slidetype/misc/slideFactory';
import { LABEL, Label } from '../../main/slidetype/index';
import { labelPool } from '../../main/slidetype/types/label/slideTypeLabel';
import type { AnswerType, SlideInterface } from '../../main/slide/slideInterface';

function make(props: Partial<SlideInterface> = {}): Label {
  const s = LABEL();
  s.setProperties({
    type: 'label',
    txt: 'Label it',
    img: 'd.svg',
    map: 'd.map.svg',
    ans: ['Aorta', 'Atrium', 'Valve'] as AnswerType,
    distractors: ['Vein'],
    isExercise: true,
    ...props,
  } as unknown as SlideInterface);
  return s;
}

afterEach(() => RANDOM.remove());

describe('Label model', () => {
  it('is created by the factory registry', () => {
    expect(getInstance('label')).toBeInstanceOf(Label);
    expect(getInstance('label').type).toBe('label');
  });

  it('parses txt, img, map, ans, distractors and isExercise', () => {
    const s = make();
    expect(s.txt).toContain('Label it');
    expect(s.img).toBe('d.svg');
    expect(s.map).toBe('d.map.svg');
    expect(s.ans).toEqual(['Aorta', 'Atrium', 'Valve']);
    expect(s.distractors).toEqual(['Vein']);
    expect(s.isExercise).toBe(true);
  });

  it('keeps an area-list map as given', () => {
    const map = [{ id: '1', shape: 'rect', coords: [0, 0, 5, 5] }];
    expect(make({ map }).map).toEqual(map);
  });

  it('treats missing distractors as none', () => {
    const s = make({ distractors: undefined });
    expect(s.distractors).toEqual([]);
    expect(s.o).toEqual(['Aorta', 'Atrium', 'Valve']);
  });

  it('does not share the distractors array with the source', () => {
    const src = ['Vein'];
    const s = make({ distractors: src });
    src.push('Other');
    expect(s.distractors).toEqual(['Vein']);
  });

  it('counts answers by blank, not by pool size', () => {
    expect(make().getAnswerCount()).toBe(3);
  });

  it('builds the pool as ans then distractors when RANDOM is off', () => {
    expect(make().o).toEqual(['Aorta', 'Atrium', 'Valve', 'Vein']);
  });

  it('shuffles the pool when RANDOM is on, keeping the same labels', () => {
    RANDOM.set();
    const ans = Array.from({ length: 12 }, (_, i) => `L${i}`);
    const pools = Array.from({ length: 5 }, () => make({ ans: ans as AnswerType, distractors: [] }).o);
    pools.forEach((p) => expect([...p].sort()).toEqual([...ans].sort()));
    expect(pools.some((p) => p.join() !== ans.join())).toBe(true);
  });

  it('never shuffles a non-exercise slide', () => {
    RANDOM.set();
    const ans = Array.from({ length: 12 }, (_, i) => `L${i}`);
    expect(labelPool(ans, [], false)).toEqual(ans);
  });

  it('survives a missing ans when building the pool', () => {
    expect(labelPool(undefined as unknown as string[], ['x'], true)).toEqual(['x']);
  });

  it('can be re-instantiated from an already processed slide (review path)', () => {
    const again = LABEL();
    again.setProperties(make());
    expect(again.ans).toEqual(['Aorta', 'Atrium', 'Valve']);
    expect(again.distractors).toEqual(['Vein']);
  });
});

describe('Label evaluation (Evaluate.GAP / Result.CORRELATED)', () => {
  const correct = ['Aorta', 'Atrium', 'Valve'];

  it('is correct when every blank is right', () => {
    const s = make();
    expect(evaluateAnswer(s, correct as AnswerType)).toBe(true);
    expect(s.result()).toEqual([true, true, true]);
  });

  it('is incorrect, with a per-blank result, when one is wrong', () => {
    const s = make();
    expect(evaluateAnswer(s, ['Aorta', 'Valve', 'Valve'] as AnswerType)).toBe(false);
    expect(s.result()).toEqual([true, false, true]);
  });

  it('marks a placed distractor wrong', () => {
    const s = make();
    expect(evaluateAnswer(s, ['Aorta', 'Atrium', 'Vein'] as AnswerType)).toBe(false);
    expect(s.result()).toEqual([true, true, false]);
  });

  it('marks empty blanks wrong', () => {
    const s = make();
    expect(evaluateAnswer(s, ['Aorta', '', ''] as AnswerType)).toBe(false);
    expect(s.result()).toEqual([true, false, false]);
  });

  it('allows a repeated label in ans, as gap does', () => {
    const s = make({ ans: ['Valve', 'Valve'] as AnswerType, distractors: [] });
    expect(evaluateAnswer(s, ['Valve', 'Valve'] as AnswerType)).toBe(true);
    expect(s.o).toEqual(['Valve', 'Valve']);
  });

  it('round-trips the response as a string array', () => {
    const s = make();
    s.setResults(correct as AnswerType);
    expect(s.getRes()).toEqual(correct);
  });
});
