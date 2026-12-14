import { describe, it, expect } from 'vitest';
import ChoiceExercise from '../../../vue/components/exercise/ChoiceExercise.vue';
import { MC, MaFactory } from '../../main/slidetype/index';
import {
  answerEvents,
  classesOf,
  click,
  isAnswered,
  makeSlide,
  mountExercise,
  mountRestored,
} from './exerciseHarness';

const single = () => makeSlide(MC(), { txt: 'Pick', o: ['car', 'bus', 'train'] });
const multi = () =>
  makeSlide(new MaFactory().instance(), { txt: 'Pick two', o: ['a', 'b', 'c', 'd'], numans: 2 });

describe('ChoiceExercise: single answer', () => {
  it('reports a correct answer and marks it', async () => {
    const w = await mountExercise(ChoiceExercise, single(), { multiple: false });
    await click(w, 'option-0');
    expect(answerEvents(w)).toEqual([{ selected: 'car', correct: true }]);
    expect(classesOf(w, 'option-0')).toContain('sf-option--correct');
    expect(classesOf(w, 'option-1')).toContain('sf-option--dimmed');
    expect(isAnswered(w)).toBe(true);
  });

  it('marks a wrong choice and reveals the right one', async () => {
    const w = await mountExercise(ChoiceExercise, single(), { multiple: false });
    await click(w, 'option-1');
    expect(answerEvents(w)).toEqual([{ selected: 'bus', correct: false }]);
    expect(classesOf(w, 'option-1')).toContain('sf-option--incorrect');
    expect(classesOf(w, 'option-0')).toContain('sf-option--correct');
  });

  it('is locked after answering, and Continue is passed on', async () => {
    const w = await mountExercise(ChoiceExercise, single(), { multiple: false });
    await click(w, 'option-1', 'option-0', 'continue');
    expect(answerEvents(w)).toHaveLength(1);
    expect(w.emitted('continue')).toHaveLength(1);
  });

  it('renders an image option as a labelled image', async () => {
    const slide = makeSlide(MC(), { txt: 'Pick', o: ['car', 'bus'] });
    slide.o = ['<img src="img/car.svg">', 'bus'];
    const w = await mountExercise(ChoiceExercise, slide, { multiple: false });
    const img = w.get('img');
    expect(img.attributes('src')).toBe('img/car.svg');
    expect(img.attributes('alt')).toBe('car');
  });
});

describe('ChoiceExercise: multiple answers', () => {
  it('toggles selections and submits them sorted on Done', async () => {
    const w = await mountExercise(ChoiceExercise, multi(), { multiple: true });
    await click(w, 'option-1', 'option-2', 'option-2', 'option-0');
    expect(classesOf(w, 'option-1')).toContain('sf-option--selected');
    expect(classesOf(w, 'option-2')).toContain('sf-option--idle');
    expect(isAnswered(w)).toBe(false);
    await click(w, 'done');
    expect(answerEvents(w)).toEqual([{ selected: ['a', 'b'], correct: true }]);
  });

  it('marks a wrong selection, and Done cannot submit twice', async () => {
    const w = await mountExercise(ChoiceExercise, multi(), { multiple: true });
    await click(w, 'option-0', 'option-2', 'done', 'option-1', 'done');
    expect(answerEvents(w)).toEqual([{ selected: ['a', 'c'], correct: false }]);
    expect(classesOf(w, 'option-2')).toContain('sf-option--incorrect');
    expect(classesOf(w, 'option-1')).toContain('sf-option--correct');
  });
});

describe('ChoiceExercise: restored', () => {
  it('shows a saved single answer without emitting again', async () => {
    const w = await mountRestored(ChoiceExercise, single(), 'bus', { multiple: false });
    expect(classesOf(w, 'option-1')).toContain('sf-option--incorrect');
    expect(isAnswered(w)).toBe(true);
    expect(answerEvents(w)).toEqual([]);
  });

  it('shows a saved multiple answer', async () => {
    const w = await mountRestored(ChoiceExercise, multi(), ['a', 'b'], { multiple: true });
    expect(classesOf(w, 'option-0')).toContain('sf-option--correct');
    expect(isAnswered(w)).toBe(true);
  });

  it('shows an answer submitted with nothing selected as answered', async () => {
    const w = await mountRestored(ChoiceExercise, multi(), [], { multiple: true });
    expect(isAnswered(w)).toBe(true);
    expect(classesOf(w, 'option-0')).toContain('sf-option--correct');
  });

  it('stays unanswered when nothing was saved', async () => {
    const w = await mountRestored(ChoiceExercise, single(), '', { multiple: false });
    expect(isAnswered(w)).toBe(false);
    expect(classesOf(w, 'option-0')).toContain('sf-option--idle');
  });
});
