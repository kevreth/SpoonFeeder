<template>
  <div class="review-session-overlay" data-cy="review-session">
    <div v-if="summaryVisible" class="review-summary" data-cy="review-summary">
      <p class="review-summary-score">{{ correctCount }} / {{ totalCount }} correct</p>
      <p class="review-summary-pct">{{ pct }}%</p>
      <button id="review-done-btn" data-cy="review-done" class="review-summary-btn" @click="handleDone">
        Return to course
      </button>
    </div>
    <div v-else class="review-active">
      <div class="review-quit-bar">
        <button id="review-quit-btn" data-cy="review-quit" class="review-quit-btn" @click="handleQuit">
          <q-icon name="close" size="14px" />
          Quit review
        </button>
      </div>
      <NarrationControl />
      <div class="review-slide" data-cy="review-slide">
        <component
          :is="exerciseComponent"
          v-if="exerciseComponent && currentSlide"
          :key="currentIndex"
          :slide="currentSlide"
          :multiple="currentSlide.type === 'ma' || currentSlide.type === 'ema'"
          :restored="false"
          @answer="handleAnswer"
          @continue="handleContinue"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount, type Component } from 'vue';
import type { SlideInterface } from '../../../ts/main/slide/slideInterface';
import type { ReviewBoundary, ReviewRecord, ReviewType, SlideResult } from '../../../ts/main/review/reviewTypes';
import { computeSlideResults } from '../../../ts/main/review/reviewSelector';
import { recordReviewAnswer } from '../../../ts/main/review/scheduleService';
import { saveDraftState } from '../../../ts/main/review/reviewStorage';
import { buildDraft } from '../../../ts/main/review/reviewDraft';
import { COURSE_NAME } from '../../../ts/main/dataaccess/webstorage/webStorage';
import { appClock } from '../../../ts/main/infrastructure/storage/storageInit';
import { EXERCISE_COMPONENTS } from '../exercise/exerciseComponents';
import NarrationControl from '../narration/NarrationControl.vue';
import { useNarration } from '../../composables/useNarration';
import type { AnswerType } from '../../../ts/main/slide/slideInterface';

const props = defineProps<{
  slides: SlideInterface[];
  boundary: ReviewBoundary;
  reviewType: ReviewType;
  /** Resume support (PRD-008): index of the next unanswered slide and results so far. */
  startIndex?: number;
  startResults?: SlideResult[];
}>();

const emit = defineEmits<{
  complete: [record: ReviewRecord];
  quit: [];
}>();

// Review drives the same exercise components as the main quiz path, but holds
// its own slide index and result tally. Unlike the main path, review never
// calls slide.saveData() — answers must not mutate course progress (ADR-023).
const currentIndex = ref(Math.min(props.startIndex ?? 0, Math.max(props.slides.length - 1, 0)));
const results = ref<SlideResult[]>([...(props.startResults ?? [])]);
const summaryVisible = ref(false);
const correctCount = ref(0);
const totalCount = ref(0);

// Persist progress so a refresh can resume (review PRD §13.3). `nextIndex` is the
// next unanswered slide; slides.length means every slide has been answered.
function persistDraft(nextIndex: number): void {
  const courseName = COURSE_NAME.get();
  if (!courseName) return;
  void saveDraftState(
    buildDraft(props.boundary, props.reviewType, props.slides, nextIndex, results.value),
    courseName,
  ).catch(() => undefined);
}

function showSummary(): void {
  const { correct, total } = computeSlideResults(results.value);
  correctCount.value = correct;
  totalCount.value = total;
  summaryVisible.value = true;
}

if ((props.startIndex ?? 0) >= props.slides.length) {
  showSummary(); // every slide was answered before the refresh
} else {
  persistDraft(props.startIndex ?? 0);
}
const pct = computed(() =>
  totalCount.value > 0 ? Math.round((correctCount.value / totalCount.value) * 100) : 0,
);

const currentSlide = computed<SlideInterface | null>(() => props.slides[currentIndex.value] ?? null);

const exerciseComponent = computed<Component | null>(() => {
  const type = currentSlide.value?.type;
  return type ? (EXERCISE_COMPONENTS[type] ?? null) : null;
});

// The exercise component has already called evaluateAnswer() (setting slide.res)
// by the time Continue fires, so slide.evaluate() reflects the user's response.
// Review prompts are narrated like lesson exercises (PRD-018 T-180).
const { narrator } = useNarration();
watch(currentSlide, (slide) => {
  if (slide) void narrator.onSlide(slide);
}, { immediate: true });
onBeforeUnmount(() => narrator.cancel());

function handleAnswer({ correct }: { selected: AnswerType; correct: boolean }): void {
  const slide = currentSlide.value;
  if (slide && !slide.immediateConclusion) void narrator.onAnswer(slide, correct);
}

function handleContinue(): void {
  narrator.cancel();
  const slide = currentSlide.value;
  if (slide) {
    const evaluation = slide.evaluate();
    results.value.push({
      slideTxt: slide.txt,
      correct: evaluation.correct,
      total: evaluation.responses,
    });
    // Schedule per answered slide so a quit or refresh keeps the work (PRD-007).
    const correct = evaluation.responses > 0 && evaluation.correct === evaluation.responses;
    void recordReviewAnswer(slide, correct);
  }
  persistDraft(currentIndex.value + 1);
  if (currentIndex.value < props.slides.length - 1) {
    currentIndex.value++;
  } else {
    showSummary();
  }
}

function handleDone(): void {
  const record: ReviewRecord = {
    scopeKey: props.boundary.scopeKey,
    scopeType: props.boundary.scopeType,
    unitIndex: props.boundary.unitIndex,
    unitName: props.boundary.unitName,
    lessonIndex: props.boundary.lessonIndex,
    lessonName: props.boundary.lessonName,
    reviewType: props.reviewType,
    date: appClock.now(),
    correct: correctCount.value,
    total: totalCount.value,
  };
  emit('complete', record);
}

function handleQuit(): void {
  emit('quit');
}
</script>

<style scoped>
.review-session-overlay {
  position: fixed;
  inset: 0;
  z-index: 900;
}

.review-active {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  background: var(--sf-color-surface);
  pointer-events: all;
}

.review-quit-bar {
  align-self: flex-end;
  padding: 1rem;
}

.review-quit-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 8px 16px;
  border: 0.5px solid rgba(125, 211, 252, 0.35);
  border-radius: 8px;
  background: transparent;
  color: #9fd8f5;
  cursor: pointer;
  font-size: 13px;
}

.review-slide {
  flex: 1;
  width: 100%;
  max-width: 700px;
  margin: 0 auto;
  padding: 0 1rem 2rem;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
  overflow-y: auto;
}

.review-summary {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: var(--sf-color-surface);
  pointer-events: all;
}

.review-summary-score {
  color: #e7edf7;
  font-size: 22px;
  font-weight: 500;
  margin: 0;
}

.review-summary-pct {
  color: #6d7f9e;
  font-size: 13px;
  margin: 0.25rem 0 1.5rem;
}

.review-summary-btn {
  padding: 12px 32px;
  border: none;
  border-radius: 10px;
  background: var(--sf-color-primary);
  color: var(--sf-color-surface);
  cursor: pointer;
  font-size: 1rem;
}

.review-summary-btn:hover {
  background: var(--sf-color-primary);
  opacity: 0.85;
}
</style>
