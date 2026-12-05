import type { SlideInterface } from '../../../slide/index';
import { SlideInitializer } from '../../misc/slideInitializer';
import { Evaluate } from '../../strategies/evaluateStrategy';
import { Result } from '../../strategies/resultStrategy';
import { Label } from './slideTypeLabel';

export class LabelFactory extends SlideInitializer {
  constructor() {
    super('label');
  }
  public instance(): SlideInterface {
    return new Label(this.type, Evaluate.GAP, Result.CORRELATED);
  }
}
export const LABEL = () => new LabelFactory().instance() as Label;
