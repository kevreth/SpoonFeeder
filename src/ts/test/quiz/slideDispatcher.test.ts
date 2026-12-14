import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { showSlides } from '../../main/quiz/slideDispatcher';
import { Json } from '../../main/dataaccess/saveData/saveFile';
import { SaveData } from '../../main/dataaccess/saveData/saveData';
import { useSlideStore } from '../../../vue/stores/slideStore';
import type { AnswerType, SlideInterface } from '../../main/slide/slideInterface';

function makeSlide(txt: string): SlideInterface {
  return { txt, type: 'mc', res: '', cont: false } as unknown as SlideInterface;
}

const saved = (txt: string, cont: boolean, result = 'mine') =>
  new SaveData(txt, result as AnswerType, '20240101000000', cont);

/** Runs showSlides as a page load would, over three slides and these saves. */
async function resume(saves: SaveData[]) {
  vi.spyOn(SaveData, 'get').mockResolvedValue(saves);
  await showSlides(document);
  return useSlideStore();
}

beforeEach(() => {
  setActivePinia(createPinia());
  Json.set([makeSlide('q1'), makeSlide('q2'), makeSlide('q3')]);
});

afterEach(() => vi.restoreAllMocks());

describe('showSlides', () => {
  it('begins at the first slide when nothing is saved', async () => {
    const store = await resume([]);
    expect(store.currentSlide?.txt).toBe('q1');
    expect(store.currentSlideType).toBe('mc');
    expect(store.restored).toBe(false);
  });

  it('moves to the following slide when the last answer was continued past', async () => {
    const store = await resume([saved('q1', true)]);
    expect(store.currentSlide?.txt).toBe('q2');
    expect(store.restored).toBe(false);
  });

  it('returns to an answered slide, restored with its response', async () => {
    const store = await resume([saved('q1', true), saved('q2', false, 'bus')]);
    expect(store.currentSlide?.txt).toBe('q2');
    expect(store.restored).toBe(true);
    expect(store.currentSlide?.res).toBe('bus');
    expect(store.currentSlide?.cont).toBe(false);
  });

  it('marks the quiz complete when every slide is answered', async () => {
    const store = await resume([saved('q1', true), saved('q2', true), saved('q3', true)]);
    expect(store.quizComplete).toBe(true);
    expect(store.currentSlide).toBeNull();
  });

  it('asks for a unit when the last slide is saved but earlier answers were deleted', async () => {
    const store = await resume([saved('q3', true)]);
    expect(store.quizComplete).toBe(false);
    expect(store.choosing).toBe(true);
  });
});
