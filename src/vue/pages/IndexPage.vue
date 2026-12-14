<template>
  <CourseSelector
    v-model="courseList"
    @closeInfo="courseList = false"
    :isEnable="isEnable"
  />
  <ReviewPrompt
    v-if="showPrompt && currentBoundary"
    :title="promptTitle"
    :scope-type="currentBoundary.scopeType"
    :focused-count="focusedCount"
    :cumulative-count="cumulativeCount"
    @skip="onPromptChoice('skip')"
    @start="onPromptChoice"
  />
  <ReviewResumePrompt
    v-if="draftOffer"
    :label="draftOffer.label"
    :mode="draftOffer.mode"
    @resume="onResumeDraft"
    @discard="onDiscardDraft"
  />
  <ReviewSession
    v-if="showSession && currentBoundary && reviewSlides.length > 0"
    :slides="reviewSlides"
    :boundary="currentBoundary"
    :review-type="currentReviewType"
    :start-index="resumeIndex"
    :start-results="resumeResults"
    @complete="onSessionComplete"
    @quit="onSessionQuit"
  />
  <q-page class="wrapContent row items-center justify-evenly">
    <!-- Hidden audio element for answer feedback (replaces per-conclude Audio()) -->
    <audio ref="audioEl" data-cy="answer-audio" style="display: none"></audio>

    <!-- Main quiz end screen (replaces legacy doc.body.innerHTML = evaluate(...) + startOverButton) -->
    <div v-if="quizComplete" class="sf-end-screen" data-cy="end-screen">
      <div v-html="endScreenHtml"></div>
      <button id="startOver" class="startOver" type="button" data-cy="start-over" @click="reloadPage">
        Start Over
      </button>
    </div>

    <!--
      Main quiz slide surface. All exercise types render through the Vue
      <component> switcher (PRD-001/003). The switcher is hidden while a review
      session/prompt is active so the two surfaces never overlap.
    -->
    <!-- Nothing left ahead, but earlier units are unfinished (PRD-026). -->
    <div v-if="choosing && !showSession && !showPrompt" data-cy="choose-unit">
      <p class="sf-choose">{{ $t('units.choose') }}</p>
      <UnitList />
    </div>

    <div v-show="!quizComplete && !choosing" class="sf-slide-surface">
      <NarrationControl v-if="!showSession && !showPrompt" />
      <GroupContextBanner
        v-if="currentSlide && currentSlide.groupId && !showSession && !showPrompt"
        :slide="currentSlide"
      />
      <!-- Outside the keyed exercise component, so a stage persists across slides (PRD-013). -->
      <StagePlayer
        :key="jumps"
        v-if="currentSlide && !showSession && !showPrompt"
        :stage-ref="currentSlide.stage"
        :slide-key="currentSlide.txt"
        :restored="restored"
      />
      <component
        :is="exerciseComponent"
        v-if="exerciseComponent && currentSlide && !showSession && !showPrompt"
        :key="`${jumps}:${slideNumber}:${currentSlide.txt}`"
        :slide="currentSlide"
        :multiple="currentSlideType === 'ma' || currentSlideType === 'ema'"
        :restored="restored"
        @answer="handleAnswer"
        @continue="handleContinue"
      />
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, computed, onMounted, type Component } from 'vue';
import { storeToRefs } from 'pinia';
import {
  loadCourseListing,
  switchCourse,
  COURSE_NAME,
  setCourseListing,
  SaveData,
  CourseFile,
  buildBoundaryMap,
  extractPool,
  countReviewableExercises,
  sampleExercises,
  appendReviewRecord,
  clearDraftState,
  setPreAdvanceHook,
  setHighestReachedIndex,
  showSlides,
  Json,
  evaluate,
  postRender,
  firePreAdvanceHook,
  completedBy,
  finishedPrefix,
  writePosition,
  AudioPlayer,
  MUTE,
} from '../mediator';
import type { ReviewBoundary, ReviewRecord, ReviewType, AnswerType, SlideResult } from '../mediator';
import type { ReviewDraftState } from '../../ts/main/review/reviewTypes';
import { reviewLaunchPending, dueCount } from '../composables/reviewMenuState';
import {
  buildDueReview,
  installScheduleHooks,
  refreshDueState,
  subscribeDue,
  subscribeDraftOffer,
  restoreDraft,
  describeDraft,
} from '../../ts/main/review/index';
import CourseSelector from '../components/menuoverlay/menubtn/droplist/courseselector/CourseSelector.vue';
import ReviewPrompt from '../components/review/ReviewPrompt.vue';
import ReviewSession from '../components/review/ReviewSession.vue';
import ReviewResumePrompt from '../components/review/ReviewResumePrompt.vue';
import type { SlideInterface } from '../../ts/main/slide/slideInterface';
import { SAMPLE_SIZES } from '../../ts/main/review/reviewTypes';
import { useSlideStore } from '../stores/slideStore';
import reloadPage from '../composables/startOver';
import { EXERCISE_COMPONENTS } from '../components/exercise/exerciseComponents';
import GroupContextBanner from '../components/exercise/GroupContextBanner.vue';
import StagePlayer from '../components/stage/StagePlayer.vue';
import UnitList from '../components/units/UnitList.vue';
import NarrationControl from '../components/narration/NarrationControl.vue';
import { useNarration } from '../composables/useNarration';
import { markSentence, markWord, readAlongTarget } from '../../ts/main/narration';

/* ── Main quiz rendering (PRD-001, ADR-019) ─────────────────────────────────
 * The Pinia slide store is driven by SlideDispatcher. Every exercise type
 * renders through the <component :is="exerciseComponent"> switcher, keyed off
 * the slide type via the shared EXERCISE_COMPONENTS map (also used by the
 * review path — PRD-003).
 */
const slideStore = useSlideStore();
const { currentSlide, currentSlideType, quizComplete, restored, choosing, jumps } = storeToRefs(slideStore);

/** Tells apart slides whose text is the same or empty. */
const slideNumber = computed(() => (currentSlide.value ? Json.get().indexOf(currentSlide.value) : -1));

const exerciseComponent = computed<Component | null>(() => {
  const type = currentSlideType.value;
  return type ? (EXERCISE_COMPONENTS[type] ?? null) : null;
});

// Narration (PRD-018): speaks only; never advances, delays or disables Continue.
const { narrator, settings } = useNarration();
// Sentence-level read-along (PRD-014): mark the sentence being spoken.
narrator.onSegment((seg) => {
  const surface = document.querySelector('.sf-slide-surface');
  if (!surface) return;
  const target = settings.readAlong !== 'OFF' && seg ? readAlongTarget(surface, seg) : null;
  // An answer is marked by its whole button; a sentence by its text.
  const button = seg?.role === 'option' ? target?.root : undefined;
  surface.querySelectorAll('.sf-reading').forEach((el) => el.classList.remove('sf-reading'));
  button?.classList.add('sf-reading');
  markSentence(target?.root ?? surface, button ? null : (target?.text ?? null));
});
narrator.onWord((seg, from, to) => {
  const surface = document.querySelector('.sf-slide-surface');
  const words = settings.readAlong === 'WORD' || settings.readAlong === 'SYLLABLE';
  const target = surface && words ? readAlongTarget(surface, seg) : null;
  if (target) markWord(target.root, target.text, from, to);
});
watch(currentSlide, (slide) => {
  if (slide && !quizComplete.value && !showSession.value && !showPrompt.value)
    void narrator.onSlide(slide);
});
watch(quizComplete, (done) => {
  if (done) narrator.cancel();
});
watch(choosing, (now) => {
  if (now) narrator.cancel();
});
// An explanation belongs to the slide that was left. Run at once, so the new
// slide's narration is not the one cancelled.
watch(
  jumps,
  () => {
    narrator.cancel();
    showExplain.value = false;
    explainText.value = '';
  },
  { flush: 'sync' },
);

const audioEl = ref<HTMLAudioElement | null>(null);
let audioPlayer: AudioPlayer | null = null;

const showExplain = ref(false);
const explainText = ref('');
const endScreenHtml = computed(() => (quizComplete.value ? evaluate(Json.get()) : ''));

// MathJax/highlight after the Vue end screen renders.
watch(quizComplete, (done) => {
  if (done) void nextTick(() => postRender(document));
});

function handleAnswer({ selected, correct }: { selected: AnswerType; correct: boolean }): void {
  const slide = currentSlide.value;
  if (!slide) return;
  slide.setRes(selected);
  // immediateConclusion slides (info) record a save but play no audio —
  // mirrors the legacy conclude2 path.
  // Visual and tactile learners hear no sound cues; the feedback is on screen.
  const silent = settings.access === 'VISUAL' || settings.access === 'TACTILE';
  if (!slide.immediateConclusion && !silent) audioPlayer?.playAudio(correct);
  void slide.saveData().then(() => {
    if (currentSlide.value === slide) writePosition(Json.get().indexOf(slide));
    slideStore.answerSaved();
  });
  if (!slide.immediateConclusion) void narrator.onAnswer(slide, correct);
  showExplain.value = !!slide.exp;
  explainText.value = slide.exp ?? '';
}

async function handleContinue(): Promise<void> {
  const slide = currentSlide.value;
  if (!slide) return;
  const txt = slide.txt;
  narrator.cancel();
  showExplain.value = false;
  explainText.value = '';
  await SaveData.setContinueTrue(txt);
  // The slide itself, not the first with its text: texts can repeat.
  const found = Json.get().indexOf(slide);
  const index = found < 0 ? Json.findMatchingSlide(txt) : found;
  writePosition(index, true);
  await firePreAdvanceHook(index);
  await showSlides(document);
}

onMounted(() => {
  if (audioEl.value) audioPlayer = new AudioPlayer(audioEl.value, MUTE);
});

const courseList = ref(false);
const isEnable = ref(false);

const showPrompt = ref(false);
const showSession = ref(false);
const currentBoundary = ref<ReviewBoundary | null>(null);
const currentReviewType = ref<ReviewType>('focused');
const reviewSlides = ref<SlideInterface[]>([]);
const focusedCount = ref(0);
const cumulativeCount = ref(0);
const promptTitle = ref('');

// Resume support (PRD-008)
const resumeIndex = ref<number | undefined>(undefined);
const resumeResults = ref<SlideResult[] | undefined>(undefined);
const draftOffer = ref<{ draft: ReviewDraftState; label: string; mode: 'offer' | 'stale' } | null>(
  null,
);

subscribeDraftOffer((draft) => {
  if (showSession.value) return;
  draftOffer.value = { draft, label: describeDraft(draft), mode: 'offer' };
});

function onDiscardDraft(): void {
  draftOffer.value = null;
  const courseName = COURSE_NAME.get();
  if (courseName) void clearDraftState(courseName);
}

function onResumeDraft(): void {
  const offer = draftOffer.value;
  const course = CourseFile.get();
  if (!offer || !course) return;
  const restored = restoreDraft(offer.draft, course);
  if (!restored) {
    const courseName = COURSE_NAME.get();
    if (courseName) void clearDraftState(courseName);
    draftOffer.value = { ...offer, mode: 'stale' };
    return;
  }
  draftOffer.value = null;
  reviewSlides.value = restored.slides;
  currentBoundary.value = restored.boundary;
  currentReviewType.value = restored.reviewType;
  resumeIndex.value = restored.currentIndex;
  resumeResults.value = restored.results;
  showSession.value = true;
}

let _resolvePrompt: ((choice: 'skip' | ReviewType) => void) | null = null;
let _resolveSession: (() => void) | null = null;

function buildPromptTitle(boundary: ReviewBoundary): string {
  if (boundary.scopeType === 'lesson') {
    const n = (boundary.lessonIndex ?? 0) + 1;
    return `Lesson ${n} — ${boundary.lessonName ?? ''} complete.`;
  }
  if (boundary.scopeType === 'unit') {
    const n = boundary.unitIndex + 1;
    return `Unit ${n} — ${boundary.unitName} complete.`;
  }
  return 'Course complete.';
}

watch(reviewLaunchPending, async (req) => {
  if (!req) return;
  reviewLaunchPending.value = null;
  await runReviewSession(req.boundary, req.type);
});

setPreAdvanceHook(async (finishedIndex: number) => {
  const course = CourseFile.get();
  if (!course) return;

  const courseName = COURSE_NAME.get();
  const saves = SaveData.getSaved();
  if (courseName) setHighestReachedIndex(finishedPrefix(Json.get(), saves), courseName);
  void refreshDueState(); // a newly completed scope can unlock due items

  const bmap = buildBoundaryMap(course);
  const matching = completedBy(bmap, finishedIndex, Json.get(), Json.sections(), saves);
  if (matching.length === 0) return;

  for (const boundary of matching) {
    const focused = countReviewableExercises(course, boundary, 'focused');
    if (focused === 0) continue;

    const cumulative = countReviewableExercises(course, boundary, 'cumulative');
    focusedCount.value = Math.min(focused, SAMPLE_SIZES[boundary.scopeType]);
    cumulativeCount.value = Math.min(cumulative, SAMPLE_SIZES[boundary.scopeType]);
    promptTitle.value = buildPromptTitle(boundary);
    currentBoundary.value = boundary;

    const choice = await new Promise<'skip' | ReviewType>((resolve) => {
      _resolvePrompt = resolve;
      showPrompt.value = true;
    });

    showPrompt.value = false;
    await nextTick();
    if (choice === 'skip') continue;

    await runReviewSession(boundary, choice);
  }
});

function onPromptChoice(choice: 'skip' | ReviewType): void {
  _resolvePrompt?.(choice);
  _resolvePrompt = null;
}

async function runReviewSession(boundary: ReviewBoundary, type: ReviewType): Promise<void> {
  let sampled: SlideInterface[];
  if (boundary.scopeType === 'due') {
    sampled = await buildDueReview();
    if (sampled.length === 0) return;
  } else {
    const course = CourseFile.get();
    const pool = extractPool(course, boundary, type);
    const saves = await SaveData.get();
    sampled = sampleExercises(pool, saves, boundary.scopeType);
  }
  resumeIndex.value = undefined;
  resumeResults.value = undefined;
  reviewSlides.value = sampled;
  currentReviewType.value = type;
  currentBoundary.value = boundary;

  await new Promise<void>((resolve) => {
    _resolveSession = resolve;
    showSession.value = true;
  });
}

function onSessionComplete(record: ReviewRecord): void {
  showSession.value = false;
  const courseName = COURSE_NAME.get();
  if (courseName) {
    void clearDraftState(courseName)
      .then(() => appendReviewRecord(record, courseName))
      .then(() => refreshDueState());
  }
  _resolveSession?.();
  _resolveSession = null;
}

function onSessionQuit(): void {
  showSession.value = false;
  const courseName = COURSE_NAME.get();
  if (courseName) void clearDraftState(courseName);
  void refreshDueState();
  _resolveSession?.();
  _resolveSession = null;
}

installScheduleHooks();
subscribeDue((state) => {
  dueCount.value = state.dueCount;
});

loadCourseListing((yml) => {
  setCourseListing(yml);
  initialize();
});

function initialize() {
  const userChose = localStorage.getItem('userChoseCourse');
  let courseName = COURSE_NAME.get();

  console.log('savedCourse from localStorage:', courseName);
  console.log('DEFAULT_COURSE from env:', import.meta.env.DEFAULT_COURSE);
  console.log('userChoseCourse flag:', userChose);

  if (!userChose || courseName == null || courseName == 'null') {
    courseName = import.meta.env.DEFAULT_COURSE || 'test';
    console.log('falling back to:', courseName);
  }
  console.log('switching to course:', courseName);
  if (courseName) switchCourse(courseName);
}
</script>

<style>
.sf-choose {
  text-align: center;
}
/* Read-along: background plus underline, so colour is not the only cue. */
::highlight(sf-read-along) {
  background-color: rgba(255, 213, 0, 0.45);
  text-decoration: underline;
}
.sf-option.sf-reading {
  background: #7a6400 !important;
  border-color: #ffd500 !important;
}
::highlight(sf-read-word) {
  background-color: #ffd500;
  color: #000;
}
</style>
