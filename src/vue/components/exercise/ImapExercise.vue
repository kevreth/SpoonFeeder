<template>
  <div class="sf-imap" data-cy="imap-exercise">
    <p v-if="slide.txt" class="sf-imap-inst" v-html="slide.txt"></p>
    <div class="sf-imap-stage" data-cy="imap">
      <img
        ref="imgEl"
        class="sf-imap-img"
        :src="slide.img"
        alt=""
        data-cy="imap-image"
        @load="onImageLoad"
        @error="onImageError"
      />
      <svg
        v-if="overlay && viewBox"
        class="sf-imap-overlay"
        :viewBox="viewBox"
        preserveAspectRatio="none"
        role="group"
        aria-label="Image regions"
        data-cy="imap-overlay"
      >
        <component
          :is="region.tag"
          v-for="region in overlay.regions"
          :id="region.id"
          :key="region.id"
          v-bind="region.attrs"
          class="sf-region"
          :class="regionClass(region.id)"
          role="button"
          :tabindex="answered ? -1 : 0"
          :aria-label="region.name"
          :aria-disabled="answered ? 'true' : undefined"
          :data-cy="`imap-region-${region.id}`"
          @click="onRegion(region.id)"
          @keydown.enter.prevent="onRegion(region.id)"
          @keydown.space.prevent="onRegion(region.id)"
        />
      </svg>
    </div>
    <p v-if="error" class="sf-imap-error" role="alert" data-cy="imap-error">
      {{ error }}
    </p>
    <ContinueButton :visible="answered" @click="emit('continue')" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import ContinueButton from './ContinueButton.vue';
import { evaluateAnswer } from '../../mediator';
import type { SlideInterface, AnswerType } from '../../mediator';
import {
  loadOverlay,
  validateOverlay,
  OverlayError,
} from '../../../ts/main/slidetype/types/imap/imapOverlay';
import type { Overlay } from '../../../ts/main/slidetype/types/imap/imapOverlay';

const props = withDefaults(
  defineProps<{ slide: SlideInterface; restored?: boolean }>(),
  { restored: false }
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
const answered = ref(false);
const correct = ref(false);
const selected = ref('');

// An SVG overlay carries its own coordinate space; an area list uses the
// image's natural pixel size, known once the image has loaded.
const viewBox = computed<string | null>(() => {
  if (overlay.value === null) return null;
  if (overlay.value.viewBox !== null) return overlay.value.viewBox;
  const size = naturalSize.value;
  return size !== null ? `0 0 ${size.w} ${size.h}` : null;
});

function regionClass(id: string): Record<string, boolean> {
  return {
    'sf-region--locked': answered.value,
    'sf-region--correct': answered.value && id === selected.value && correct.value,
    'sf-region--incorrect': answered.value && id === selected.value && !correct.value,
  };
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

function mark(id: string): void {
  selected.value = id;
  correct.value = evaluateAnswer(props.slide, id as AnswerType);
  answered.value = true;
}

function onRegion(id: string): void {
  if (answered.value) return;
  mark(id);
  emit('answer', { selected: id as AnswerType, correct: correct.value });
}

onMounted(async () => {
  try {
    const loaded = await loadOverlay(props.slide.map);
    validateOverlay(loaded, props.slide.ans);
    overlay.value = loaded;
  } catch (e) {
    error.value =
      e instanceof OverlayError ? e.message : 'The image map could not be loaded.';
    return;
  }
  // A cached image can finish loading before the load handler is attached.
  if (imgEl.value?.complete && imgEl.value.naturalWidth > 0) onImageLoad();
  if (props.restored) {
    const res = props.slide.res;
    if (typeof res === 'string' && res !== '') mark(res);
  }
});
</script>

<style scoped>
.sf-imap {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sf-gap-answer);
  color: var(--sf-color-on-surface);
}
/* The image sets the size; the overlay is stretched over exactly the same box. */
.sf-imap-stage {
  position: relative;
  width: 100%;
  max-width: 100%;
  line-height: 0;
}
.sf-imap-img {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 0 auto;
}
.sf-imap-overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.sf-region {
  fill: transparent;
  stroke: none;
  cursor: pointer;
}
.sf-region:hover {
  fill: var(--sf-color-on-surface);
  fill-opacity: 0.18;
}
.sf-region:focus-visible {
  outline: none;
  stroke: var(--sf-color-on-surface);
  stroke-width: 3;
  vector-effect: non-scaling-stroke;
}
.sf-region--locked {
  cursor: default;
  pointer-events: none;
}
.sf-region--correct {
  fill: var(--sf-color-correct);
  fill-opacity: 0.5;
}
.sf-region--incorrect {
  fill: var(--sf-color-incorrect);
  fill-opacity: 0.5;
}
.sf-imap-error {
  margin: 0;
  color: var(--sf-color-incorrect);
}
</style>
