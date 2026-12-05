import { describe, it, expect, vi, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { VueDraggable } from 'vue-draggable-plus';
import LabelExercise from '../../../vue/components/exercise/LabelExercise.vue';
import { LABEL } from '../../main/slidetype/index';
import type { SlideInterface, AnswerType } from '../../main/slide/slideInterface';
import type { ImapArea } from '../../main/slidetype/types/imap/imapOverlay';

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 100">
  <rect id="1" aria-label="Left block" x="10" y="30" width="80" height="40"/>
  <rect id="2" aria-label="Middle block" x="110" y="30" width="80" height="40"/>
  <rect id="3" x="210" y="30" width="80" height="40"/>
</svg>`;

const ANS = ['Red', 'Green', 'Blue'];

function makeSlide(
  map: string | ImapArea[] = SVG,
  over: Partial<SlideInterface> = {}
): SlideInterface {
  const s = LABEL();
  s.setProperties({
    type: 'label',
    txt: 'Label the blocks',
    img: 'diagram.png',
    map,
    ans: ANS as AnswerType,
    distractors: ['Yellow'],
    isExercise: true,
    ...over,
  } as unknown as SlideInterface);
  return s;
}

const global = { stubs: { 'q-btn': true } };

async function mountIt(slide: SlideInterface, restored = false) {
  const w = mount(LabelExercise, { props: { slide, restored }, global });
  await flushPromises();
  return w;
}

type Wrapper = Awaited<ReturnType<typeof mountIt>>;

async function place(w: Wrapper, token: number, blank: number) {
  await w.get(`[data-cy="label-token-${token}"]`).trigger('click');
  await w.get(`[data-cy="label-slot-${blank}"]`).trigger('click');
}

function loadImage(w: Wrapper, width: number, height: number) {
  const img = w.get('[data-cy="label-image"]');
  Object.defineProperty(img.element, 'naturalWidth', { value: width, configurable: true });
  Object.defineProperty(img.element, 'naturalHeight', { value: height, configurable: true });
  return img.trigger('load');
}

afterEach(() => vi.restoreAllMocks());

describe('LabelExercise: rendering', () => {
  it('shows the image, the pool (ans then distractors) and one blank per region', async () => {
    const w = await mountIt(makeSlide());
    expect(w.get('[data-cy="label-image"]').attributes('src')).toBe('diagram.png');
    expect(w.text()).toContain('Label the blocks');
    const pool = w.findAll('[data-cy="label-pool"] .sf-token').map((t) => t.text());
    expect(pool).toEqual(['Red', 'Green', 'Blue', 'Yellow']);
    expect(w.findAll('.sf-label-slot')).toHaveLength(3);
    expect(w.get('[data-cy="label-remaining"]').text()).toBe('4');
  });

  it('positions each blank at its region as percentages of the diagram, so it scales', async () => {
    const w = await mountIt(makeSlide());
    const style = w.get('[data-cy="label-slot-1"]').attributes('style') ?? '';
    // centre of (10,30,80,40) in a 300x100 space
    expect(style).toContain('left: 16.666');
    expect(style).toContain('top: 50%');
    expect(style).toContain('max(26.666');
    expect(style).toContain('max(40%');
  });

  it('keeps a small region at least a touch target wide, centred on the same spot', async () => {
    const tiny = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 100"><rect id="1" x="100" y="40" width="4" height="4"/><rect id="2" x="0" y="0" width="30" height="30"/><rect id="3" x="50" y="0" width="30" height="30"/></svg>`;
    const w = await mountIt(makeSlide(tiny));
    const style = w.get('[data-cy="label-slot-1"]').attributes('style') ?? '';
    expect(style).toMatch(/width: max\([\d.]+%, var\(--sf-min-touch\)\)/);
    expect(style).toMatch(/height: max\([\d.]+%, var\(--sf-min-touch\)\)/);
    expect(style).toContain('left: 34%'); // centre x = 102 of 300, top 42 of 100
    expect(style).toContain('top: 42%');
  });

  it('works with a raster or SVG image, and exposes accessible blank names', async () => {
    const w = await mountIt(makeSlide(SVG, { img: 'diagram.svg' }));
    expect(w.get('[data-cy="label-image"]').attributes('src')).toBe('diagram.svg');
    expect(w.get('[data-cy="label-slot-1"]').attributes('aria-label')).toBe('Blank 1: Left block');
    expect(w.get('[data-cy="label-slot-3"]').attributes('aria-label')).toBe('Blank 3: 3');
  });

  it('orders blanks by id even when the overlay file lists them differently', async () => {
    const shuffled = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 100"><rect id="3" x="210" y="30" width="80" height="40"/><rect id="1" x="10" y="30" width="80" height="40"/><rect id="2" x="110" y="30" width="80" height="40"/></svg>`;
    const w = await mountIt(makeSlide(shuffled));
    expect(w.findAll('.sf-label-slot').map((s) => s.attributes('data-cy'))).toEqual([
      'label-slot-1',
      'label-slot-2',
      'label-slot-3',
    ]);
    // region 1 is the left block, and ans[0] answers it
    await place(w, 0, 1);
    await place(w, 1, 2);
    await place(w, 2, 3);
    expect(w.emitted('answer')![0]![0]).toEqual({ selected: ANS, correct: true });
  });

  it('sizes an area-list overlay from the image once it has loaded', async () => {
    const areas: ImapArea[] = [
      { id: '1', shape: 'rect', coords: [0, 0, 100, 100] },
      { id: '2', shape: 'circle', coords: [150, 50, 30] },
      { id: '3', shape: 'poly', coords: [200, 0, 300, 0, 250, 100] },
    ];
    const w = await mountIt(makeSlide(areas));
    expect(w.findAll('.sf-label-slot')).toHaveLength(0);
    await loadImage(w, 300, 100);
    expect(w.findAll('.sf-label-slot')).toHaveLength(3);
    expect(w.get('[data-cy="label-slot-1"]').attributes('style')).toContain('left: 16.666');
  });

  it('loads a map from a file path', async () => {
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(SVG, { status: 200 }));
    const w = await mountIt(makeSlide('src/courses/test/label.map.svg'));
    expect(spy).toHaveBeenCalledWith('src/courses/test/label.map.svg');
    expect(w.findAll('.sf-label-slot')).toHaveLength(3);
  });

  it('falls back to ans order when the model gave no pool', async () => {
    const slide = makeSlide();
    slide.o = [];
    const w = await mountIt(slide);
    expect(w.findAll('[data-cy="label-pool"] .sf-token').map((t) => t.text())).toEqual(ANS);
  });
});

describe('LabelExercise: click-to-place', () => {
  it('moves a picked label into a blank and counts down', async () => {
    const w = await mountIt(makeSlide());
    await place(w, 0, 1);
    expect(w.get('[data-cy="label-slot-1"]').text()).toBe('Red');
    expect(w.get('[data-cy="label-remaining"]').text()).toBe('3');
    expect(w.emitted('answer')).toBeUndefined();
  });

  it('does nothing when a blank is clicked with nothing picked', async () => {
    const w = await mountIt(makeSlide());
    await w.get('[data-cy="label-slot-1"]').trigger('click');
    expect(w.get('[data-cy="label-remaining"]').text()).toBe('4');
  });

  it('toggles the picked label off when it is clicked twice', async () => {
    const w = await mountIt(makeSlide());
    const tok = w.get('[data-cy="label-token-0"]');
    await tok.trigger('click');
    expect(tok.classes()).toContain('sf-token--picked');
    await tok.trigger('click');
    expect(tok.classes()).not.toContain('sf-token--picked');
  });

  it('returns a placed label to the pool when its blank is clicked', async () => {
    const w = await mountIt(makeSlide());
    await place(w, 0, 1);
    await w.get('[data-cy="label-slot-1"]').trigger('click');
    expect(w.get('[data-cy="label-remaining"]').text()).toBe('4');
    expect(w.get('[data-cy="label-slot-1"]').text()).toBe('');
  });

  it('ignores clicks on an already placed label (only the pool is pickable)', async () => {
    const w = await mountIt(makeSlide());
    await place(w, 0, 1);
    await w.get('[data-cy="label-slot-1"] [data-cy="label-token-0"]').trigger('click');
    await w.get('[data-cy="label-slot-2"]').trigger('click');
    expect(w.get('[data-cy="label-slot-2"]').text()).toBe('');
  });

  it('does not place into a full blank', async () => {
    const w = await mountIt(makeSlide());
    await place(w, 0, 1);
    await w.get('[data-cy="label-token-1"]').trigger('click');
    await w.get('[data-cy="label-slot-1"]').trigger('click'); // returns Red instead
    expect(w.get('[data-cy="label-slot-1"]').text()).toBe('');
  });
});

describe('LabelExercise: drag-and-drop', () => {
  function draggables(w: Wrapper) {
    return w.findAllComponents(VueDraggable);
  }

  it('allows at most one label per blank', async () => {
    const w = await mountIt(makeSlide());
    const slot1 = draggables(w)[1]!;
    const group = slot1.props('group') as { name: string; put: () => boolean };
    expect(group.name).toBe('label');
    expect(group.put()).toBe(true);
    slot1.vm.$emit('update:modelValue', [{ id: 0, text: 'Red' }]);
    await flushPromises();
    expect(group.put()).toBe(false);
  });

  it('finishes and scores when every blank is filled by dragging', async () => {
    const w = await mountIt(makeSlide());
    const d = draggables(w);
    d[0]!.vm.$emit('update:modelValue', []); // pool emptied of the placed labels
    d[1]!.vm.$emit('update:modelValue', [{ id: 0, text: 'Red' }]);
    d[2]!.vm.$emit('update:modelValue', [{ id: 1, text: 'Green' }]);
    d[3]!.vm.$emit('update:modelValue', [{ id: 2, text: 'Blue' }]);
    await flushPromises();
    expect(w.emitted('answer')![0]![0]).toEqual({ selected: ANS, correct: true });
  });

  it('is disabled once answered', async () => {
    const w = await mountIt(makeSlide());
    await place(w, 0, 1);
    await place(w, 1, 2);
    await place(w, 2, 3);
    draggables(w).forEach((d) => expect(d.props('disabled')).toBe(true));
  });
});

describe('LabelExercise: answering', () => {
  it('marks every blank correct and shows the summary once all are filled', async () => {
    const w = await mountIt(makeSlide());
    await place(w, 0, 1);
    await place(w, 1, 2);
    await place(w, 2, 3);
    expect(w.emitted('answer')).toEqual([[{ selected: ANS, correct: true }]]);
    [1, 2, 3].forEach((k) =>
      expect(w.get(`[data-cy="label-slot-${k}"]`).classes()).toContain('sf-label-slot--correct')
    );
    expect(w.get('[data-cy="label-summary"]').text()).toContain('Number correct: 3');
    expect(w.get('[data-cy="label-summary"]').text()).toContain('100%');
    expect(w.get('[data-cy="continue"]').classes()).not.toContain('sf-continue-btn--hidden');
  });

  it('marks a wrong blank incorrect, shows the right label there, and scores the slide wrong', async () => {
    const w = await mountIt(makeSlide());
    await place(w, 1, 1); // Green into 1 (wrong)
    await place(w, 0, 2); // Red into 2 (wrong)
    await place(w, 2, 3); // Blue into 3 (right)
    expect(w.emitted('answer')).toEqual([
      [{ selected: ['Green', 'Red', 'Blue'], correct: false }],
    ]);
    expect(w.get('[data-cy="label-slot-1"]').classes()).toContain('sf-label-slot--incorrect');
    expect(w.get('[data-cy="label-slot-1"]').text()).toBe('Red');
    expect(w.get('[data-cy="label-slot-3"]').classes()).toContain('sf-label-slot--correct');
    expect(w.get('[data-cy="label-summary"]').text()).toContain('Number correct: 1');
    expect(w.get('[data-cy="label-summary"]').text()).toContain('33%');
  });

  it('counts a placed distractor as wrong', async () => {
    const w = await mountIt(makeSlide());
    await place(w, 0, 1);
    await place(w, 1, 2);
    await place(w, 3, 3); // Yellow
    expect(w.emitted('answer')![0]![0]).toEqual({ selected: ['Red', 'Green', 'Yellow'], correct: false });
    expect(w.get('[data-cy="label-slot-3"]').classes()).toContain('sf-label-slot--incorrect');
  });

  it('ignores clicks after the exercise has been answered', async () => {
    const w = await mountIt(makeSlide());
    await place(w, 0, 1);
    await place(w, 1, 2);
    await place(w, 2, 3);
    await w.get('[data-cy="label-slot-1"]').trigger('click');
    await w.get('[data-cy="label-token-3"]').trigger('click');
    expect(w.emitted('answer')).toHaveLength(1);
    expect(w.get('[data-cy="label-slot-1"]').text()).toBe('Red');
  });

  it('supports a repeated label in ans', async () => {
    const two = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><rect id="1" x="0" y="0" width="40" height="40"/><rect id="2" x="50" y="0" width="40" height="40"/></svg>`;
    const w = await mountIt(makeSlide(two, { ans: ['Valve', 'Valve'] as AnswerType, distractors: [] }));
    await place(w, 0, 1);
    await place(w, 1, 2);
    expect(w.emitted('answer')![0]![0]).toEqual({ selected: ['Valve', 'Valve'], correct: true });
  });

  it('emits continue', async () => {
    const w = await mountIt(makeSlide());
    await place(w, 0, 1);
    await place(w, 1, 2);
    await place(w, 2, 3);
    await w.get('[data-cy="continue"]').trigger('click');
    expect(w.emitted('continue')).toHaveLength(1);
  });
});

describe('LabelExercise: restore', () => {
  it('re-marks a saved response without emitting an answer', async () => {
    const slide = makeSlide();
    slide.res = ['Red', 'Blue', 'Blue'] as AnswerType;
    const w = await mountIt(slide, true);
    expect(w.emitted('answer')).toBeUndefined();
    expect(w.get('[data-cy="label-slot-1"]').classes()).toContain('sf-label-slot--correct');
    expect(w.get('[data-cy="label-slot-2"]').classes()).toContain('sf-label-slot--incorrect');
    expect(w.get('[data-cy="label-slot-2"]').text()).toBe('Green');
    expect(w.get('[data-cy="label-summary"]').text()).toContain('Number correct: 2');
    expect(w.get('[data-cy="continue"]').classes()).not.toContain('sf-continue-btn--hidden');
  });

  it('does nothing without a saved response, or when not asked to restore', async () => {
    const fresh = await mountIt(makeSlide(), true);
    expect(fresh.get('[data-cy="label-remaining"]').text()).toBe('4');
    const slide = makeSlide();
    slide.res = ['Red', 'Green', 'Blue'] as AnswerType;
    const ignored = await mountIt(slide, false);
    expect(ignored.get('[data-cy="label-remaining"]').text()).toBe('4');
  });
});

describe('LabelExercise: errors', () => {
  it.each([
    ['region count differs from ans', SVG, { ans: ['Red', 'Green'] as AnswerType }, /3 regions but ans has 2/],
    ['a distractor equals an answer', SVG, { distractors: ['Red'] }, /Distractor "Red"/],
    [
      'ids are not 1..N',
      SVG.replace('id="3"', 'id="9"'),
      {},
      /"3" is missing/,
    ],
  ])('shows a message and no blanks when %s', async (_n, map, over, message) => {
    const w = await mountIt(makeSlide(map as string, over as Partial<SlideInterface>));
    expect(w.get('[data-cy="label-error"]').text()).toMatch(message as RegExp);
    expect(w.findAll('.sf-label-slot')).toHaveLength(0);
  });

  it('shows a message when there is no map', async () => {
    const w = await mountIt(makeSlide(''));
    expect(w.get('[data-cy="label-error"]').text()).toMatch(/no map/);
  });

  it('shows a message when the map file cannot be loaded', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 404 }));
    const w = await mountIt(makeSlide('missing.svg'));
    expect(w.get('[data-cy="label-error"]').text()).toMatch(/HTTP 404/);
  });

  it('shows a generic message for an unexpected failure', async () => {
    // An array whose .some() throws a plain TypeError (not an OverlayError).
    const hostile = new Proxy(['Red', 'Green', 'Blue'], {
      get(target, key, receiver) {
        if (key === 'some') throw new TypeError('boom');
        return Reflect.get(target, key, receiver);
      },
    });
    const slide = makeSlide();
    slide.ans = hostile as unknown as AnswerType;
    const w = await mountIt(slide);
    expect(w.get('[data-cy="label-error"]').text()).toMatch(/could not be loaded/);
  });

  it('reports an image with no intrinsic size when an area list needs one', async () => {
    const areas: ImapArea[] = [
      { id: '1', shape: 'rect', coords: [0, 0, 10, 10] },
      { id: '2', shape: 'rect', coords: [20, 0, 30, 10] },
      { id: '3', shape: 'rect', coords: [40, 0, 50, 10] },
    ];
    const w = await mountIt(makeSlide(areas));
    await loadImage(w, 0, 0);
    expect(w.get('[data-cy="label-error"]').text()).toMatch(/no intrinsic size/);
  });

  it('does not complain about image size for an SVG overlay', async () => {
    const w = await mountIt(makeSlide());
    await loadImage(w, 0, 0);
    expect(w.find('[data-cy="label-error"]').exists()).toBe(false);
  });

  it('reports an image that fails to load', async () => {
    const w = await mountIt(makeSlide());
    await w.get('[data-cy="label-image"]').trigger('error');
    expect(w.get('[data-cy="label-error"]').text()).toMatch(/could not be loaded/);
  });
});
