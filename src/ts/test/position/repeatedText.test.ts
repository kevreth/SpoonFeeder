// A slide whose text repeats an earlier one must not trap the learner (PRD-026).
import { beforeEach, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { Json } from '../../main/dataaccess/saveData/saveFile';
import { SaveData } from '../../main/dataaccess/saveData/saveData';
import { COURSE_NAME } from '../../main/dataaccess/webstorage/webStorage';
import { showSlides } from '../../main/quiz/slideDispatcher';
import { writePosition } from '../../main/course/position/positionStore';
import { useSlideStore } from '../../../vue/stores/slideStore';
import type { SlideInterface } from '../../main/slide/slideInterface';

beforeEach(() => {
  setActivePinia(createPinia());
  localStorage.clear();
  COURSE_NAME.set('repeats');
  Json.set(['a', 'same', 'b', 'same', 'c'].map((txt) => ({ txt, type: 'info' }) as unknown as SlideInterface));
});

it('can be walked to the end', async () => {
  const store = useSlideStore();
  const seen: string[] = [];
  for (let step = 0; step < 8 && !store.quizComplete; step++) {
    await showSlides(document);
    if (store.quizComplete) break;
    const { txt } = store.currentSlide!;
    seen.push(txt);
    await SaveData.set(txt, 'x', false);
    await SaveData.setContinueTrue(txt);
  }
  expect(store.quizComplete).toBe(true);
  expect(seen).toEqual(['a', 'same', 'b', 'c']);
});

// Placeholder courses have slides with no text, which are never recorded.
it('passes slides without text, including two in a row', async () => {
  COURSE_NAME.set('blanks');
  Json.set(['a', '', '', 'c'].map((txt) => ({ txt, type: 'info' }) as unknown as SlideInterface));
  const store = useSlideStore();
  const seen: number[] = [];
  for (let step = 0; step < 8 && !store.quizComplete; step++) {
    await showSlides(document);
    if (store.quizComplete) break;
    const index = Json.get().indexOf(store.currentSlide!);
    seen.push(index);
    const { txt } = store.currentSlide!;
    await SaveData.set(txt, 'x', false);
    await SaveData.setContinueTrue(txt);
    writePosition(index, true);
  }
  expect(store.quizComplete).toBe(true);
  expect(seen).toEqual([0, 1, 2, 3]);
});
