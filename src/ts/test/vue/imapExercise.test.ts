import { describe, it, expect, vi, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import ImapExercise from '../../../vue/components/exercise/ImapExercise.vue';
import { IMAP } from '../../main/slidetype/index';
import type { SlideInterface, AnswerType } from '../../main/slide/slideInterface';
import type { ImapArea } from '../../main/slidetype/types/imap/imapOverlay';

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50">
  <rect id="blue" aria-label="Blue square" x="0" y="0" width="50" height="50"/>
  <rect id="yellow" x="50" y="0" width="50" height="50"/>
</svg>`;

const AREAS: ImapArea[] = [
  { id: 'left', shape: 'rect', coords: [0, 0, 100, 100] },
  { id: 'right', shape: 'circle', coords: [150, 50, 30], name: 'Right circle' },
];

function makeSlide(map: string | ImapArea[], ans = 'blue', img = 'pic.png'): SlideInterface {
  const s = IMAP();
  s.setProperties({
    type: 'imap',
    txt: 'Pick one',
    img,
    map,
    ans: ans as AnswerType,
    isExercise: true,
  } as unknown as SlideInterface);
  return s;
}

const global = { stubs: { 'q-btn': true } };

async function mountIt(slide: SlideInterface, restored = false) {
  const w = mount(ImapExercise, { props: { slide, restored }, global });
  await flushPromises();
  return w;
}

function loadImage(w: ReturnType<typeof mount>, width: number, height: number) {
  const img = w.get('[data-cy="imap-image"]');
  Object.defineProperty(img.element, 'naturalWidth', { value: width, configurable: true });
  Object.defineProperty(img.element, 'naturalHeight', { value: height, configurable: true });
  return img.trigger('load');
}

afterEach(() => vi.restoreAllMocks());

describe('ImapExercise: rendering', () => {
  it('shows the image and one region per overlay shape, keeping the region ids', async () => {
    const w = await mountIt(makeSlide(SVG, 'blue', 'pic.png'));
    expect(w.get('[data-cy="imap-image"]').attributes('src')).toBe('pic.png');
    expect(w.get('[data-cy="imap-overlay"]').attributes('viewBox')).toBe('0 0 100 50');
    expect(w.find('#blue').exists()).toBe(true);
    expect(w.find('[data-cy="imap-region-yellow"]').exists()).toBe(true);
    expect(w.text()).toContain('Pick one');
  });

  it('works with an SVG image as well as a raster one', async () => {
    const w = await mountIt(makeSlide(SVG, 'blue', 'diagram.svg'));
    expect(w.get('[data-cy="imap-image"]').attributes('src')).toBe('diagram.svg');
    expect(w.findAll('.sf-region')).toHaveLength(2);
  });

  it('sizes an area-list overlay from the image once it has loaded', async () => {
    const w = await mountIt(makeSlide(AREAS, 'left'));
    expect(w.find('[data-cy="imap-overlay"]').exists()).toBe(false);
    await loadImage(w, 200, 100);
    expect(w.get('[data-cy="imap-overlay"]').attributes('viewBox')).toBe('0 0 200 100');
    expect(w.findAll('.sf-region')).toHaveLength(2);
  });

  it('loads a map from a file path', async () => {
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(SVG, { status: 200 }));
    const w = await mountIt(makeSlide('src/courses/test/imap.map.svg'));
    expect(spy).toHaveBeenCalledWith('src/courses/test/imap.map.svg');
    expect(w.findAll('.sf-region')).toHaveLength(2);
  });
});

describe('ImapExercise: answering', () => {
  it('marks a correct answer, locks the other regions and shows continue', async () => {
    const w = await mountIt(makeSlide(SVG));
    expect(w.get('[data-cy="continue"]').classes()).toContain('sf-continue-btn--hidden');
    await w.get('#blue').trigger('click');
    expect(w.emitted('answer')).toEqual([[{ selected: 'blue', correct: true }]]);
    expect(w.get('#blue').classes()).toContain('sf-region--correct');
    expect(w.get('#yellow').classes()).toContain('sf-region--locked');
    expect(w.get('#yellow').classes()).not.toContain('sf-region--correct');
    expect(w.get('[data-cy="continue"]').classes()).not.toContain('sf-continue-btn--hidden');
  });

  it('marks an incorrect answer', async () => {
    const w = await mountIt(makeSlide(SVG));
    await w.get('#yellow').trigger('click');
    expect(w.emitted('answer')).toEqual([[{ selected: 'yellow', correct: false }]]);
    expect(w.get('#yellow').classes()).toContain('sf-region--incorrect');
  });

  it('ignores clicks after the exercise has been answered', async () => {
    const w = await mountIt(makeSlide(SVG));
    await w.get('#blue').trigger('click');
    await w.get('#yellow').trigger('click');
    expect(w.emitted('answer')).toHaveLength(1);
  });

  it('emits continue', async () => {
    const w = await mountIt(makeSlide(SVG));
    await w.get('#blue').trigger('click');
    await w.get('[data-cy="continue"]').trigger('click');
    expect(w.emitted('continue')).toHaveLength(1);
  });

  it('answers an area-list region too', async () => {
    const w = await mountIt(makeSlide(AREAS, 'right'));
    await loadImage(w, 200, 100);
    await w.get('#right').trigger('click');
    expect(w.emitted('answer')).toEqual([[{ selected: 'right', correct: true }]]);
  });
});

describe('ImapExercise: keyboard and accessibility', () => {
  it('makes regions focusable buttons with accessible names', async () => {
    const w = await mountIt(makeSlide(SVG));
    const blue = w.get('#blue');
    expect(blue.attributes('role')).toBe('button');
    expect(blue.attributes('tabindex')).toBe('0');
    expect(blue.attributes('aria-label')).toBe('Blue square');
    expect(w.get('#yellow').attributes('aria-label')).toBe('yellow'); // falls back to the id
    expect(w.get('[data-cy="imap-overlay"]').attributes('role')).toBe('group');
  });

  it.each(['enter', 'space'])('answers on %s', async (key) => {
    const w = await mountIt(makeSlide(SVG));
    await w.get('#blue').trigger('keydown', { key: key === 'space' ? ' ' : 'Enter', code: key === 'space' ? 'Space' : 'Enter' });
    expect(w.emitted('answer')).toEqual([[{ selected: 'blue', correct: true }]]);
  });

  it('uses area names as accessible names', async () => {
    const w = await mountIt(makeSlide(AREAS, 'left'));
    await loadImage(w, 200, 100);
    expect(w.get('#right').attributes('aria-label')).toBe('Right circle');
    expect(w.get('#left').attributes('aria-label')).toBe('left');
  });

  it('removes regions from the tab order once answered', async () => {
    const w = await mountIt(makeSlide(SVG));
    await w.get('#blue').trigger('click');
    expect(w.get('#yellow').attributes('tabindex')).toBe('-1');
    expect(w.get('#yellow').attributes('aria-disabled')).toBe('true');
  });

  it('ignores other keys', async () => {
    const w = await mountIt(makeSlide(SVG));
    await w.get('#blue').trigger('keydown', { key: 'a', code: 'KeyA' });
    expect(w.emitted('answer')).toBeUndefined();
  });
});

describe('ImapExercise: restore', () => {
  it('re-marks a saved response without emitting an answer', async () => {
    const slide = makeSlide(SVG);
    slide.res = 'yellow' as AnswerType;
    const w = await mountIt(slide, true);
    expect(w.get('#yellow').classes()).toContain('sf-region--incorrect');
    expect(w.emitted('answer')).toBeUndefined();
    expect(w.get('[data-cy="continue"]').classes()).not.toContain('sf-continue-btn--hidden');
  });

  it('does nothing when restored but there is no saved response', async () => {
    const w = await mountIt(makeSlide(SVG), true);
    expect(w.get('#blue').classes()).not.toContain('sf-region--locked');
  });

  it('does not restore unless asked to', async () => {
    const slide = makeSlide(SVG);
    slide.res = 'yellow' as AnswerType;
    const w = await mountIt(slide, false);
    expect(w.get('#yellow').classes()).not.toContain('sf-region--incorrect');
  });
});

describe('ImapExercise: errors', () => {
  it('shows a message and no overlay when the answer matches no region', async () => {
    const w = await mountIt(makeSlide(SVG, 'green'));
    expect(w.get('[data-cy="imap-error"]').text()).toMatch(/matches no region/);
    expect(w.find('[data-cy="imap-overlay"]').exists()).toBe(false);
  });

  it('shows a message when there is no map', async () => {
    const w = await mountIt(makeSlide('', 'blue'));
    expect(w.get('[data-cy="imap-error"]').text()).toMatch(/no map/);
  });

  it('shows a message when the map file cannot be loaded', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 404 }));
    const w = await mountIt(makeSlide('missing.svg'));
    expect(w.get('[data-cy="imap-error"]').text()).toMatch(/HTTP 404/);
  });

  it('shows a generic message for an unexpected failure', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      throw new TypeError('boom');
    });
    const w = await mountIt(makeSlide('x.svg'));
    expect(w.get('[data-cy="imap-error"]').text()).toMatch(/Could not load the map "x.svg"/);
  });

  it('reports an image with no intrinsic size when an area list needs one', async () => {
    const w = await mountIt(makeSlide(AREAS, 'left'));
    await loadImage(w, 0, 0);
    expect(w.get('[data-cy="imap-error"]').text()).toMatch(/no intrinsic size/);
  });

  it('does not complain about image size for an SVG overlay', async () => {
    const w = await mountIt(makeSlide(SVG));
    await loadImage(w, 0, 0);
    expect(w.find('[data-cy="imap-error"]').exists()).toBe(false);
  });

  it('reports an image that fails to load', async () => {
    const w = await mountIt(makeSlide(SVG));
    await w.get('[data-cy="imap-image"]').trigger('error');
    expect(w.get('[data-cy="imap-error"]').text()).toMatch(/could not be loaded/);
  });
});
