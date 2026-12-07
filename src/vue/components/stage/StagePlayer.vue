<template>
  <div ref="box" class="sf-stage" :class="{ 'sf-stage--on': stageRef }">
    <canvas
      v-show="visible"
      ref="canvas"
      class="sf-stage-canvas"
      data-cy="stage"
      :data-stage="stageRef"
      aria-hidden="true"
      :style="{ height: `${height}px` }"
    ></canvas>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { StageEngine, loadStage, parseStageRef, stageFits, stageHeight } from '../../../ts/main/stage';
import type { Scalars, StageModule } from '../../../ts/main/stage';
import { COURSE_NAME, CourseFile } from '../../mediator';

const props = withDefaults(
  defineProps<{
    stageRef?: string | undefined;
    slideKey: string;
    restored?: boolean;
  }>(),
  { stageRef: undefined, restored: false },
);

const MIN_TEXT = 12;
const box = ref<HTMLElement | null>(null);
const canvas = ref<globalThis.HTMLCanvasElement | null>(null);
const visible = ref(false);
const height = ref(0);

// Scalar values per stage id, kept for the rest of the lesson so a scene
// resumes after a question.
const kept = new Map<string, Scalars>();
let engine: StageEngine | null = null;
let module: StageModule | null = null;
let activeId = '';
let request = 0;

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function render(): void {
  const el = canvas.value;
  const ctx = el?.getContext('2d');
  if (!el || !ctx || !engine || !module || !visible.value) return;
  const w = box.value?.clientWidth ?? 0;
  const h = height.value;
  const dpr = window.devicePixelRatio || 1;
  if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
    el.width = Math.round(w * dpr);
    el.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  module.draw(ctx, engine.values, engine.state, window.performance.now() / 1000, {
    w,
    h,
    orientation: w < h ? 'portrait' : 'landscape',
    minText: MIN_TEXT,
  });
}

/** Resize and rotation are a re-layout only: scalars, timers and state are kept. */
function layout(): void {
  const w = box.value?.clientWidth ?? 0;
  height.value = stageHeight(w, window.innerWidth, window.innerHeight);
  visible.value = module !== null && stageFits(module, w, height.value);
  engine?.redraw();
}

function release(): void {
  engine?.stop();
  engine = null;
  module = null;
  activeId = '';
  visible.value = false;
}

async function update(): Promise<void> {
  const mine = ++request;
  // A new lesson starts its scenes afresh.
  if (props.slideKey.startsWith('Lesson ')) kept.clear();
  const target = props.stageRef ? parseStageRef(props.stageRef) : null;
  if (!target) return release();
  const course = COURSE_NAME.get() ?? '';
  const file = CourseFile.get()?.stages?.[target.id];
  const id = `${course}/${target.id}`;
  if (id !== activeId) {
    release();
    const loaded = file ? await loadStage(course, file) : null;
    if (mine !== request || !loaded) return;
    module = loaded;
    activeId = id;
    const values = kept.get(id) ?? { ...loaded.def };
    kept.set(id, values);
    engine = new StageEngine(loaded, render, undefined, reducedMotion(), values);
    await nextTick();
    if (mine !== request) return;
    layout();
  }
  if (!module?.states[target.state]) return release();
  engine?.show(target.state, props.restored);
}

watch(() => [props.stageRef, props.slideKey], () => void update());
onMounted(() => {
  window.addEventListener('resize', layout);
  void update();
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', layout);
  release();
});
</script>

<style scoped>
.sf-stage {
  width: 100%;
}
.sf-stage-canvas {
  display: block;
  width: 100%;
  border-radius: 12px;
  /* The app's text spacing would otherwise widen canvas labels. */
  letter-spacing: normal;
}
</style>
