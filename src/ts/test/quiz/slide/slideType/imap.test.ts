import { beforeEach, expect, it, vi } from 'vitest';
import type { Slide } from '../../../../main/slide/slide';
import { AnswerType, IMAP } from '../../../../main/slidetype/index';
import { Imap } from '../../../../main/slidetype/types/imap/slideTypeImap';
import { SlideTest } from '../../slide.test';

class Test extends SlideTest {
  type = 'imap';
  public processJson(): void {
    const param = IMAP();
    param.txt = 'no';
    param.ans = 'no' as AnswerType;
    param.img = 'img';
    param.map = 'src/courses/test/imap.map.svg';
    param.isExercise = true;
    const testable = test.getTestable() as Imap;
    testable.img = 'img';
    testable.setProperties(param);
    expect(testable.type).toEqual(param.type);
    expect(testable.txt).toEqual(param.txt);
    expect(testable.ans).toEqual(param.ans);
    expect(testable.img).toEqual(param.img);
    expect(testable.map).toEqual(param.map);
    expect(testable.isExercise).toEqual(param.isExercise);
  }
  protected factory(): Slide {
    const evaluate = vi.fn();
    const result = vi.fn();
    return new Imap(this.type, evaluate, result);
  }
}
const test = new Test();
beforeEach(() => {
  test.beforeEach();
});
it('processJson', () => {
  test.processJson();
});
it('getSetValues', () => {
  test.getSetValues();
});
it('result', () => {
  test.result();
});
