import { shuffle } from 'lodash';
import type { SlideInterface } from '../../../slide/slideInterface';
import { Slide } from '../../../slide/slide';
import { RANDOM } from '../../../dataaccess/webstorage/webStorage';
import type { AdocVisitorInterface } from '../../misc/adocVisitor';
import { AdocVisitor } from '../../misc/adocVisitor';
import type { SlideType } from '../../misc/slideType';

// Diagram labeling (PRD-011): `ans[k-1]` is the label for overlay region `k`
// (region ids are exactly 1..N). `ans` is also the pool of labels to place,
// as in Gap; optional `distractors` join the pool but are never correct.
// ans/res are string[] — one label per blank, in region order — evaluated with
// Evaluate.GAP / Result.CORRELATED like Gap.
export class Label extends Slide implements SlideType {
  setProperties(props: SlideInterface): void {
    ({
      txt: this.txt,
      img: this.img,
      map: this.map,
      ans: this.ans,
      isExercise: this.isExercise,
    } = props);
    this.distractors = Array.isArray(props.distractors)
      ? [...props.distractors]
      : [];
    this.accept(new AdocVisitor());
    this.o = labelPool(this.ans as string[], this.distractors, this.isExercise);
  }
  accept(visitor: AdocVisitorInterface): void {
    visitor.visitLabel(this);
  }
  getAnswerCount(): number {
    return this.ans.length;
  }
}

/**
 * The labels offered to the learner: `ans` then `distractors`, shuffled when
 * the course-wide RANDOM setting is on (and the slide is a real exercise).
 */
export function labelPool(
  ans: string[],
  distractors: string[],
  isExercise: boolean,
): string[] {
  const pool = [
    ...(Array.isArray(ans) ? ans : []),
    ...distractors,
  ];
  return isExercise && RANDOM.is() ? shuffle(pool) : pool;
}
