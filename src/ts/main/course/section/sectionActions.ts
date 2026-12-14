import type { AnswerType, SectionRange, SlideInterface } from '../index';
import { SaveData } from '../../dataaccess/saveData/saveData';
import { locate } from '../position/position';
import { currentTarget, readPosition, writePosition } from '../position/positionStore';
import { ownedKeys } from './sectionData';

/**
 * DELETE (PRD-117): removes the saved answers for this section only, and keeps
 * the learner's place.
 */
export async function deleteSection(
  slides: SlideInterface[],
  range: SectionRange
): Promise<void> {
  // Where we are, read before the answers it may depend on are removed.
  const target = currentTarget();
  const stored = readPosition();
  const place = target.kind === 'slide' ? target.index : stored && locate(slides, stored);
  await remove(slides, range);
  if (place !== undefined) writePosition(place);
}

/**
 * RESTART (PRD-117, ADR-037): removes the section's saved answers and moves the
 * learner to its start. Other sections keep theirs. The caller shows the slide
 * or reloads afterwards.
 */
export async function restartSection(
  slides: SlideInterface[],
  range: SectionRange
): Promise<void> {
  await remove(slides, range);
  writePosition(range.start);
}

/** The loaded slides still hold the old answers in memory; clear them too. */
async function remove(slides: SlideInterface[], range: SectionRange): Promise<void> {
  const keys = ownedKeys(slides, range);
  await SaveData.removeKeys(keys);
  slides.forEach((slide) => {
    if (keys.has(slide.txt)) {
      slide.res = '' as AnswerType;
      slide.cont = false;
    }
  });
}
