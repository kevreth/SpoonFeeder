import type { AnswerType } from '../slide/slideInterface';
import { Json } from '../dataaccess/saveData/saveFile';
import { SaveData } from '../dataaccess/saveData/saveData';
import { resolvePosition } from '../course/position/position';
import { readPosition, writePosition } from '../course/position/positionStore';
import { useSlideStore } from '../../../vue/stores/slideStore';

/**
 * Drives quiz flow by pushing the active slide into the Pinia slide store
 * (ADR-019); the Vue layer renders reactively from the store. Which slide that
 * is comes from the position rules (PRD-026). This does not touch the DOM.
 *
 * `doc` is retained on the signature for caller compatibility. `jump` marks a
 * move to another place in the course, not the next step.
 */
export async function showSlides(_doc: Document, jump = false): Promise<void> {
  const slides = Json.get();
  const saves = await SaveData.get();
  const target = resolvePosition(slides, saves, readPosition());
  const store = useSlideStore();
  if (target.kind === 'done') return store.setQuizComplete();
  if (target.kind === 'choose') return store.setChoosing();
  const slide = slides[target.index];
  if (!slide) return;
  // Each slide shows its own record, if it has one.
  const record = saves.find((s) => s.txt === slide.txt);
  slide.res = record ? record.result : ('' as AnswerType);
  slide.cont = record?.cont ?? false;
  writePosition(target.index);
  // Counted together with the new slide, so the old one is never remounted.
  if (jump) store.jumped();
  // Answered but not continued (reload, or coming back): show the answer.
  store.setSlide(slide, slide.type, !!record && !record.cont);
}
