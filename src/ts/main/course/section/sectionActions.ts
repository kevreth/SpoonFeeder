import type { AnswerType, SectionRange, SlideInterface } from '../index';
import { SaveData } from '../../dataaccess/saveData/saveData';
import { ownedKeys } from './sectionData';

/**
 * DELETE (PRD-117): removes the saved answers for this section only. Later
 * sections keep theirs, and the learner's place in the course is unchanged.
 */
export async function deleteSection(
  slides: SlideInterface[],
  range: SectionRange
): Promise<void> {
  const keys = ownedKeys(slides, range, 'section');
  await SaveData.removeKeys(keys);
  forget(slides, keys);
}

/** The loaded slides still hold the old answers in memory; clear them too. */
function forget(slides: SlideInterface[], keys: Set<string>): void {
  slides.forEach((slide) => {
    if (keys.has(slide.txt)) {
      slide.res = '' as AnswerType;
      slide.cont = false;
    }
  });
}

/**
 * RESTART (PRD-117): removes the section's saved answers and everything after
 * them. Progress is a single position (the last saved answer), so starting a
 * section over means the course resumes there; answers to later sections go
 * with it. The caller reloads the course afterwards.
 */
export async function restartSection(
  slides: SlideInterface[],
  range: SectionRange
): Promise<void> {
  const keys = ownedKeys(slides, range, 'onward');
  await SaveData.removeKeys(keys);
  forget(slides, keys);
}
