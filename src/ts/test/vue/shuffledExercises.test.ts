// With the RANDOM setting on, ordering and fill-in slides must not show the
// answer in order.
import { afterEach, describe, expect, it, vi } from 'vitest';
import GapExercise from '../../../vue/components/exercise/GapExercise.vue';
import SortExercise from '../../../vue/components/exercise/SortExercise.vue';
import { GAP, SORT } from '../../main/slidetype/index';
import { RANDOM } from '../../main/dataaccess/webstorage/webStorage';
import { click, makeSlide, mountExercise } from './exerciseHarness';

const ans = ['a', 'b', 'c', 'd'];
const sortSlide = () => makeSlide(SORT(), { txt: 'Order these', ans });
const gapSlide = () => makeSlide(GAP(), { txt: '(1) (2) (3) (4)', ans });
const shown = (html: { text(): string }[]) => html.map((i) => i.text());

afterEach(() => {
  RANDOM.clear();
  vi.restoreAllMocks();
});

describe('ordering slides', () => {
  it('keep the written order while RANDOM is off', async () => {
    const w = await mountExercise(SortExercise, sortSlide());
    expect(shown(w.findAll('.sf-sort-item'))).toEqual(ans);
  });

  it('never start in the answer order while RANDOM is on', async () => {
    RANDOM.set();
    // Even when the shuffle happens to return the answer order.
    vi.spyOn(Math, 'random').mockReturnValue(0.999999);
    const w = await mountExercise(SortExercise, sortSlide());
    const order = shown(w.findAll('.sf-sort-item'));
    expect(order).not.toEqual(ans);
    expect([...order].sort()).toEqual(ans);
  });
});

describe('fill-in slides', () => {
  const tokens = (w: Awaited<ReturnType<typeof mountExercise>>) => shown(w.findAll('[data-cy^="token-"]'));

  it('keep the written order while RANDOM is off', async () => {
    expect(tokens(await mountExercise(GapExercise, gapSlide()))).toEqual(ans);
  });

  it('shuffle the choices while RANDOM is on, without changing what is correct', async () => {
    RANDOM.set();
    vi.spyOn(Math, 'random').mockReturnValue(0.999999);
    const w = await mountExercise(GapExercise, gapSlide());
    expect(tokens(w)).not.toEqual(ans);
    for (const i of [0, 1, 2, 3]) await click(w, `token-${i}`, `slot-${i}`);
    expect(w.get('[data-cy="gap-summary"]').text()).toContain('100%');
  });
});
