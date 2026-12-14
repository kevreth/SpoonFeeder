import { describe, it, expect } from 'vitest';
import type { VueWrapper } from '@vue/test-utils';
import ClozeTableExercise from '../../../vue/components/exercise/ClozeTableExercise.vue';
import { CLOZE_TABLE } from '../../main/slidetype/index';
import {
  answerEvents,
  classesOf,
  click,
  isAnswered,
  makeSlide,
  mountExercise,
  mountRestored,
} from './exerciseHarness';

const slide = () =>
  makeSlide(CLOZE_TABLE(), {
    txt: 'Interpret', o: ['first', 'second'],
    choices: [
      ['up', 'down'],
      ['left', 'right'],
    ],
    ans: ['up', 'right'],
  });
const menu = (w: VueWrapper) => w.findAll('.sf-cloze-dd-menu li').map((li) => li.text());
const label = (w: VueWrapper, j: number) => w.get(`[data-cy="dropdown-${j}"] .sf-cloze-dd-label`).text();

describe('ClozeTableExercise', () => {
  it('opens one dropdown at a time and closes it on a second click', async () => {
    const w = await mountExercise(ClozeTableExercise, slide());
    await click(w, 'dropdown-0');
    expect(menu(w)).toEqual(['up', 'down']);
    await click(w, 'dropdown-1');
    expect(menu(w)).toEqual(['left', 'right']);
    await click(w, 'dropdown-1');
    expect(menu(w)).toEqual([]);
  });

  it('finishes once every blank has a choice', async () => {
    const w = await mountExercise(ClozeTableExercise, slide());
    await click(w, 'dropdown-0', 'dropdown-0-option-0');
    expect(label(w, 0)).toBe('up');
    expect(label(w, 1)).toBe('Select');
    expect(menu(w)).toEqual([]);
    expect(isAnswered(w)).toBe(false);
    await click(w, 'dropdown-1', 'dropdown-1-option-1');
    expect(answerEvents(w)).toEqual([{ selected: ['up', 'right'], correct: true }]);
    expect(classesOf(w, 'dropdown-0')).toContain('sf-cloze-dd--correct');
    expect(isAnswered(w)).toBe(true);
  });

  it('marks a wrong blank and reveals its answer', async () => {
    const w = await mountExercise(ClozeTableExercise, slide());
    await click(w, 'dropdown-0', 'dropdown-0-option-1', 'dropdown-1', 'dropdown-1-option-1');
    expect(answerEvents(w)).toEqual([{ selected: ['down', 'right'], correct: false }]);
    expect(classesOf(w, 'dropdown-0')).toContain('sf-cloze-dd--incorrect');
    expect(w.get('[data-cy="dropdown-0"] .sf-cloze-dd-reveal').text()).toContain('up');
  });

  it('is locked after answering', async () => {
    const w = await mountExercise(ClozeTableExercise, slide());
    await click(w, 'dropdown-0', 'dropdown-0-option-0', 'dropdown-1', 'dropdown-1-option-1');
    await click(w, 'dropdown-0', 'continue');
    expect(menu(w)).toEqual([]);
    expect(answerEvents(w)).toHaveLength(1);
    expect(w.emitted('continue')).toHaveLength(1);
  });

  it('restores a saved answer without emitting again', async () => {
    const w = await mountRestored(ClozeTableExercise, slide(), ['down', 'right']);
    expect(label(w, 0)).toBe('down');
    expect(classesOf(w, 'dropdown-0')).toContain('sf-cloze-dd--incorrect');
    expect(isAnswered(w)).toBe(true);
    expect(answerEvents(w)).toEqual([]);
  });

  it('stays unanswered when nothing was saved', async () => {
    const w = await mountRestored(ClozeTableExercise, slide(), '');
    expect(isAnswered(w)).toBe(false);
    expect(label(w, 0)).toBe('Select');
  });
});
