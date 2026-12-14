import { describe, it, expect } from 'vitest';
import BowtieLayout from '../../../vue/components/exercise/BowtieLayout.vue';
import { BOWTIE } from '../../main/slidetype/index';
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
  makeSlide(BOWTIE(), {
    txt: 'Complete',
    o: ['sepsis', 'shock'],
    bowtieActions: ['a1', 'a2', 'a3'],
    bowtieMonitors: ['m1', 'm2', 'm3'],
    ans: ['sepsis', 'a2', 'a1', 'm2', 'm1'],
  });
const RIGHT = ['condition-0', 'action-1', 'action-0', 'monitor-1', 'monitor-0'];

describe('BowtieLayout', () => {
  it('finishes once all five picks are made, in canonical order', async () => {
    const w = await mountExercise(BowtieLayout, slide());
    await click(w, ...RIGHT.slice(0, 4));
    expect(isAnswered(w)).toBe(false);
    await click(w, 'monitor-0');
    expect(answerEvents(w)).toEqual([
      { selected: ['sepsis', 'a1', 'a2', 'm1', 'm2'], correct: true },
    ]);
    expect(classesOf(w, 'condition-0')).toContain('sf-option--correct');
    expect(classesOf(w, 'action-0')).toContain('sf-option--correct');
    expect(classesOf(w, 'monitor-0')).toContain('sf-option--correct');
    expect(isAnswered(w)).toBe(true);
  });

  it('marks wrong picks and leaves unpicked options plain', async () => {
    const w = await mountExercise(BowtieLayout, slide());
    await click(w, 'condition-1', 'action-0', 'action-2', 'monitor-0', 'monitor-2');
    expect(answerEvents(w)).toMatchObject([{ correct: false }]);
    expect(classesOf(w, 'condition-1')).toContain('sf-option--incorrect');
    expect(classesOf(w, 'action-2')).toContain('sf-option--incorrect');
    expect(classesOf(w, 'monitor-2')).toContain('sf-option--incorrect');
    expect(classesOf(w, 'condition-0')).not.toContain('sf-option--correct');
    expect(classesOf(w, 'action-1')).not.toContain('sf-option--correct');
  });

  it('allows two picks per branch, and deselection', async () => {
    const w = await mountExercise(BowtieLayout, slide());
    await click(w, 'action-0', 'action-1', 'action-2');
    expect(classesOf(w, 'action-2')).not.toContain('sf-option--selected');
    await click(w, 'action-0', 'action-2');
    expect(classesOf(w, 'action-0')).not.toContain('sf-option--selected');
    expect(classesOf(w, 'action-2')).toContain('sf-option--selected');
    await click(w, 'condition-0', 'condition-0');
    expect(classesOf(w, 'condition-0')).not.toContain('sf-option--selected');
  });

  it('is locked after answering', async () => {
    const w = await mountExercise(BowtieLayout, slide());
    await click(w, ...RIGHT, 'condition-1', 'action-0', 'continue');
    expect(answerEvents(w)).toHaveLength(1);
    expect(classesOf(w, 'action-0')).toContain('sf-option--correct');
    expect(w.emitted('continue')).toHaveLength(1);
  });

  it('restores a saved answer without emitting again', async () => {
    const w = await mountRestored(BowtieLayout, slide(), ['shock', 'a1', 'a3', 'm1', 'm2']);
    expect(classesOf(w, 'condition-1')).toContain('sf-option--incorrect');
    expect(classesOf(w, 'action-2')).toContain('sf-option--incorrect');
    expect(isAnswered(w)).toBe(true);
    expect(answerEvents(w)).toEqual([]);
  });

  it('stays unanswered when nothing was saved', async () => {
    const w = await mountRestored(BowtieLayout, slide(), '');
    expect(isAnswered(w)).toBe(false);
  });
});
