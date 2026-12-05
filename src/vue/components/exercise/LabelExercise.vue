<template>
  <div class="sf-label" data-cy="label-exercise">
    <p v-if="slide.txt" class="sf-label-inst" v-html="slide.txt"></p>

    <!-- Label pool across the top; wraps on narrow screens. -->
    <VueDraggable
      v-model="pool"
      :group="poolGroup"
      :disabled="answered || !ready"
      class="sf-label-pool"
      data-cy="label-pool"
    >
      <span
        v-for="tok in pool"
        :key="tok.id"
        class="sf-token"
        :class="{ 'sf-token--picked': picked === tok.id }"
        :data-cy="`label-token-${tok.id}`"
        @click="onTokenClick(tok.id)"
        >{{ tok.text }}</span
      >
    </VueDraggable>

    <!-- Diagram with one blank per overlay region, positioned over the image. -->
    <div class="sf-label-stage" data-cy="label-stage">
      <img
        ref="imgEl"
        class="sf-label-img"
        :src="slide.img"
        alt=""
        data-cy="label-image"
        @load="onImageLoad"
        @error="onImageError"
      />
      <template v-if="ready">
        <VueDraggable
          v-for="(blank, j) in blanks"
          :key="blank.id"
          v-model="slotLists[j]"
          :group="slotGroup(j)"
          :disabled="answered"
          class="sf-label-slot"
          :class="
            answered ? `sf-label-slot--${corr[j] ? 'correct' : 'incorrect'}` : ''
          "
          :style="blank.style"
          role="group"
          :aria-label="`Blank ${blank.id}: ${blank.name}`"
          :data-cy="`label-slot-${blank.id}`"
          @click="onSlotClick(j)"
        >
          <span
            v-for="tok in slotLists[j]"
            :key="tok.id"
            class="sf-token"
            :data-cy="`label-token-${tok.id}`"
            >{{ tok.text }}</span
          >
        </VueDraggable>
      </template>
    </div>

    <p v-if="error" class="sf-label-error" role="alert" data-cy="label-error">
      {{ error }}
    </p>
    <div class="sf-label-remaining">
      Remaining: <span data-cy="label-remaining">{{ remaining }}</span>
    </div>
    <div
      class="sf-label-summary"
      :class="{ 'sf-label-summary--hidden': !answered }"
      data-cy="label-summary"
      v-html="summaryHtml"
    ></div>

    <ContinueButton :visible="answered" @click="emit('continue')" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import type { CSSProperties } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import { isEqual } from 'lodash';
import ContinueButton from './ContinueButton.vue';
import { evaluateAnswer } from '../../mediator';
import type { SlideInterface, AnswerType } from '../../mediator';
import {
  loadOverlay,
  OverlayError,
} from '../../../ts/main/slidetype/types/imap/imapOverlay';
import type { Overlay } from '../../../ts/main/slidetype/types/imap/imapOverlay';
import {
  orderedRegions,
  regionBounds,
  validateLabel,
} from '../../../ts/main/slidetype/types/label/labelOverlay';

interface Token {
  id: number;
  text: string;
}
interface Blank {
  id: string;
  name: string;
  style: CSSProperties;
}

const props = withDefaults(
  defineProps<{ slide: SlideInterface; restored?: boolean }>(),
  { restored: false },
);

const emit = defineEmits<{
  answer: [payload: { selected: AnswerType; correct: boolean }];
  continue: [];
}>();

// The <img> element, described structurally (the lint config has no DOM element globals).
interface ImageSize {
  naturalWidth: number;
  naturalHeight: number;
  complete: boolean;
}
const imgEl = ref<ImageSize | null>(null);
const overlay = ref<Overlay | null>(null);
const naturalSize = ref<{ w: number; h: number } | null>(null);
const error = ref('');

const answers = computed<string[]>(() => (props.slide.ans as string[]) ?? []);
const pool = ref<Token[]>([]);
const slotLists = ref<Token[][]>([]);
const picked = ref<number | null>(null);
const answered = ref(false);
const correct = ref(false);
const corr = ref<boolean[]>([]);

// Coordinate space the overlay's numbers live in: its own viewBox, or for an
// area list the image's natural pixel size.
const space = computed<{ w: number; h: number } | null>(() => {
  const o = overlay.value;
  if (o === null) return null;
  if (o.viewBox !== null) {
    const p = o.viewBox.split(' ').map(Number);
    return { w: p[2]!, h: p[3]! };
  }
  return naturalSize.value;
});

const ready = computed(() => overlay.value !== null && space.value !== null);

const blanks = computed<Blank[]>(() => {
  const o = overlay.value;
  const s = space.value;
  if (o === null || s === null) return [];
  return orderedRegions(o).map((r) => {
    const b = regionBounds(r);
    const pct = (v: number, total: number): string => `${(v / total) * 100}%`;
    // Centre on the region, never smaller than a touch target: small regions
    // grow around their centre instead of moving.
    return {
      id: r.id,
      name: r.name,
      style: {
        left: pct(b.x + b.w / 2, s.w),
        top: pct(b.y + b.h / 2, s.h),
        width: `max(${pct(b.w, s.w)}, var(--sf-min-touch))`,
        height: `max(${pct(b.h, s.h)}, var(--sf-min-touch))`,
      },
    };
  });
});

const remaining = computed(() => pool.value.length);

const summaryHtml = computed(() => {
  const numCorrect = corr.value.filter(Boolean).length;
  const numAns = answers.value.length;
  const pct = numAns > 0 ? ((numCorrect / numAns) * 100).toFixed(0) : '0';
  return `Number correct: ${numCorrect} <br>\nNumber questions: ${numAns} <br>\n${pct}%`;
});

function init(): void {
  // slide.o is the pool in display order (the model applies RANDOM).
  const labels = props.slide.o.length > 0 ? props.slide.o : answers.value;
  pool.value = labels.map((text, id) => ({ id, text }));
  slotLists.value = answers.value.map(() => []);
  corr.value = [];
  answered.value = false;
  picked.value = null;
}

// At most one label per blank; cross-list moves share the 'label' group.
function slotGroup(j: number) {
  return {
    name: 'label',
    put: () => (slotLists.value[j]?.length ?? 1) < 1,
  };
}
const poolGroup = { name: 'label' };

function onTokenClick(id: number): void {
  if (answered.value) return;
  if (pool.value.some((t) => t.id === id))
    picked.value = picked.value === id ? null : id;
}

function onSlotClick(j: number): void {
  if (answered.value) return;
  const slot = slotLists.value[j];
  if (slot === undefined) return;
  if (slot.length > 0) {
    pool.value.push(slot.pop() as Token);
    return;
  }
  if (picked.value === null) return;
  const idx = pool.value.findIndex((t) => t.id === picked.value);
  if (idx < 0) return;
  slot.push(pool.value.splice(idx, 1)[0] as Token);
  picked.value = null;
  checkComplete();
}

function showCorrections(): void {
  answers.value.forEach((correctText, j) => {
    if (!corr.value[j]) slotLists.value[j] = [{ id: -(j + 1), text: correctText }];
  });
}

function finalize(): void {
  const res = slotLists.value.map((s) => s[0]?.text ?? '');
  correct.value = evaluateAnswer(props.slide, res as AnswerType);
  corr.value = answers.value.map((a, i) => isEqual(a, res[i]));
  answered.value = true;
  emit('answer', { selected: res as AnswerType, correct: correct.value });
  showCorrections();
}

function checkComplete(): void {
  if (
    !answered.value &&
    slotLists.value.length > 0 &&
    slotLists.value.every((s) => s.length === 1)
  ) {
    finalize();
  }
}

// Drag-and-drop mutates slotLists through v-model; finish once every blank is filled.
watch(slotLists, checkComplete, { deep: true });

function restore(): void {
  const res = props.slide.res;
  if (!Array.isArray(res) || res.length === 0) return;
  init();
  (res as string[]).forEach((text, j) => {
    const idx = pool.value.findIndex((t) => t.text === text);
    if (idx >= 0 && slotLists.value[j] !== undefined)
      slotLists.value[j]!.push(pool.value.splice(idx, 1)[0] as Token);
  });
  correct.value = evaluateAnswer(props.slide, res as AnswerType);
  corr.value = answers.value.map((a, i) => isEqual(a, (res as string[])[i]));
  answered.value = true;
  showCorrections();
}

function onImageLoad(): void {
  const el = imgEl.value;
  if (el === null) return;
  if (el.naturalWidth > 0 && el.naturalHeight > 0) {
    naturalSize.value = { w: el.naturalWidth, h: el.naturalHeight };
  } else if (overlay.value !== null && overlay.value.viewBox === null) {
    error.value =
      'The image has no intrinsic size, so an area-list map cannot be placed on it. Use an SVG map instead.';
  }
}

function onImageError(): void {
  error.value = 'The image could not be loaded.';
}

onMounted(async () => {
  init();
  try {
    const loaded = await loadOverlay(props.slide.map);
    validateLabel(loaded, props.slide.ans, props.slide.distractors);
    overlay.value = loaded;
  } catch (e) {
    error.value =
      e instanceof OverlayError ? e.message : 'The diagram map could not be loaded.';
    return;
  }
  if (imgEl.value?.complete && imgEl.value.naturalWidth > 0) onImageLoad();
  if (props.restored) restore();
});
</script>

<style scoped>
.sf-label {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--sf-gap-answer);
  color: var(--sf-color-on-surface);
}
.sf-label-pool {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--sf-gap-answer);
  padding: 8px;
  min-height: var(--sf-min-touch);
  background: var(--sf-color-surface);
}
.sf-label-stage {
  position: relative;
  width: 100%;
  line-height: 0;
}
.sf-label-img {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 0 auto;
}
/* Opaque so a blank reads as a drop target and hides any printed label beneath. */
.sf-label-slot {
  position: absolute;
  transform: translate(-50%, -50%);
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: normal;
  background: var(--sf-color-surface);
  border: 1.5px dashed var(--sf-color-token-border);
  border-radius: var(--sf-radius-token);
  cursor: pointer;
  overflow: hidden;
}
.sf-label-slot--correct {
  border: 1.5px solid var(--sf-color-correct);
}
.sf-label-slot--incorrect {
  border: 1.5px solid var(--sf-color-incorrect);
}
.sf-token {
  display: inline-flex;
  align-items: center;
  background: var(--sf-color-token-bg);
  color: var(--sf-color-token-text);
  border: 1.5px solid var(--sf-color-token-border);
  border-radius: var(--sf-radius-token);
  padding: 2px 8px;
  cursor: grab;
  line-height: normal;
}
.sf-label-slot .sf-token {
  border: none;
  background: transparent;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.sf-token--picked {
  outline: 2px solid var(--sf-color-primary);
}
.sf-label-error {
  margin: 0;
  color: var(--sf-color-incorrect);
}
.sf-label-summary--hidden {
  visibility: hidden;
  pointer-events: none;
}
</style>
