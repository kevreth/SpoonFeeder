import { describe, it, expect } from 'vitest';
import { flushPromises, type VueWrapper } from '@vue/test-utils';
import { VueDraggable } from 'vue-draggable-plus';
import SortExercise from '../../../vue/components/exercise/SortExercise.vue';
import { SORT } from '../../main/slidetype/index';
import {
  answerEvents,
  classesOf,
  click,
  isAnswered,
  makeSlide,
  mountExercise,
  mountRestored,
} from './exerciseHarness';

const slide = (ans = ['a', 'b', 'c']) => makeSlide(SORT(), { txt: 'Order these', ans });
const texts = (w: VueWrapper) => w.findAll('.sf-sort-item').map((i) => i.text());

/** Stands in for a drag: hands the list a new order. */
async function reorder(w: VueWrapper, order: number[]) {
  const list = w.findComponent(VueDraggable);
  const items = list.props('modelValue') as unknown[];
  list.vm.$emit('update:modelValue', order.map((i) => items[i]));
  await flushPromises();
}

describe('SortExercise', () => {
  it('reports the current order as correct when it matches', async () => {
    const w = await mountExercise(SortExercise, slide());
    await click(w, 'done');
    expect(answerEvents(w)).toEqual([{ selected: ['a', 'b', 'c'], correct: true }]);
    expect(classesOf(w, 'sort-item-0')).toContain('sf-sort-item--correct');
    expect(isAnswered(w)).toBe(true);
  });

  it('submits a reordered list and marks each position', async () => {
    const w = await mountExercise(SortExercise, slide());
    await reorder(w, [1, 0, 2]);
    await click(w, 'done');
    expect(answerEvents(w)).toEqual([{ selected: ['b', 'a', 'c'], correct: false }]);
    expect(classesOf(w, 'sort-item-1')).toContain('sf-sort-item--incorrect');
    expect(classesOf(w, 'sort-item-2')).toContain('sf-sort-item--correct');
  });

  it('is locked after answering', async () => {
    const w = await mountExercise(SortExercise, slide());
    await click(w, 'done', 'done', 'continue');
    expect(answerEvents(w)).toHaveLength(1);
    expect(w.findComponent(VueDraggable).props('disabled')).toBe(true);
    expect(w.emitted('continue')).toHaveLength(1);
  });

  it('restores a saved order without emitting again', async () => {
    const w = await mountRestored(SortExercise, slide(), ['c', 'b', 'a']);
    expect(texts(w)).toEqual(['c', 'b', 'a']);
    expect(classesOf(w, 'sort-item-2')).toContain('sf-sort-item--incorrect');
    expect(isAnswered(w)).toBe(true);
    expect(answerEvents(w)).toEqual([]);
  });

  it('stays unanswered when nothing was saved', async () => {
    const w = await mountRestored(SortExercise, slide(), '');
    expect(isAnswered(w)).toBe(false);
    expect(texts(w)).toEqual(['a', 'b', 'c']);
  });

  it('marks identical items by their text, live and restored', async () => {
    const live = await mountExercise(SortExercise, slide(['x', 'x', 'y']));
    await reorder(live, [1, 0, 2]);
    await click(live, 'done');
    expect(live.findAll('.sf-sort-item--correct')).toHaveLength(3);

    const restored = await mountRestored(SortExercise, slide(['x', 'x', 'y']), ['x', 'x', 'y']);
    expect(restored.findAll('.sf-sort-item--correct')).toHaveLength(3);
  });
});
