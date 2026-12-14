import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, type Component } from 'vue';
import type { SlideInterface, AnswerType } from '../../main/slide/slideInterface';

/** A q-btn that emits clicks. It ignores `disable`, so a component's own guard is what gets tested. */
export const QBtnStub = defineComponent({
  props: { label: { type: String, default: '' } },
  emits: ['click'],
  setup(props, { emit, slots }) {
    return () => h('button', { onClick: () => emit('click') }, [props.label, slots.default?.()]);
  },
});

export function makeSlide(
  slide: SlideInterface,
  props: Record<string, unknown>,
): SlideInterface {
  slide.setProperties({ type: slide.type, isExercise: false, ...props } as unknown as SlideInterface);
  return slide;
}

export async function mountExercise(
  component: Component,
  slide: SlideInterface,
  props: Record<string, unknown> = {},
): Promise<VueWrapper> {
  const wrapper = mount(component, {
    props: { slide, ...props },
    global: { stubs: { 'q-btn': QBtnStub } },
  });
  await flushPromises();
  return wrapper as VueWrapper;
}

/** Mounts as after a reload mid-slide, with `res` as the saved response. */
export async function mountRestored(
  component: Component,
  slide: SlideInterface,
  res: unknown,
  props: Record<string, unknown> = {},
): Promise<VueWrapper> {
  slide.setRes(res as AnswerType);
  return mountExercise(component, slide, { restored: true, ...props });
}

export async function click(w: VueWrapper, ...hooks: string[]): Promise<void> {
  for (const hook of hooks) {
    await w.get(`[data-cy="${hook}"]`).trigger('click');
    await flushPromises();
  }
}

export function classesOf(w: VueWrapper, hook: string): string[] {
  return w.get(`[data-cy="${hook}"]`).classes();
}

export function answerEvents(w: VueWrapper): unknown[] {
  return (w.emitted('answer') ?? []).map((args) => (args as unknown[])[0]);
}

export function isAnswered(w: VueWrapper): boolean {
  return !classesOf(w, 'continue').includes('sf-continue-btn--hidden');
}
