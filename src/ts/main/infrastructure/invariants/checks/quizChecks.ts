import type { InvariantRegistry } from '../InvariantRegistry';
import { Json } from '../../../dataaccess/saveData/saveFile';
import { SaveData } from '../../../dataaccess/saveData/saveData';
import { resolvePosition } from '../../../course/position/position';

export function registerQuizInvariants(registry: InvariantRegistry): void {
  registry.register({
    id: 'quiz.slides-before-save',
    subsystem: 'quiz',
    description: 'SaveData is never written before slides are loaded into Json',
    severity: 'high',
    check: async () => {
      const saves = await SaveData.get();
      if (saves.length > 0 && Json.get().length === 0) {
        throw new Error('SaveData contains entries but no slides are loaded');
      }
    },
  });

  registry.register({
    id: 'quiz.end-handler-complete',
    subsystem: 'quiz',
    description: 'A course is never finished with no slides loaded',
    severity: 'critical',
    check: async () => {
      const slides = Json.get();
      const saves = await SaveData.get();
      if (resolvePosition(slides, saves).kind === 'done' && slides.length === 0) {
        throw new Error('END state reached with no slides loaded');
      }
    },
  });
}
