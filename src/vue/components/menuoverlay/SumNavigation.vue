<template>
  <div class="naviStrip" data-cy="sum-navigation">
    <div
      :key="summary.done"
      class="naviStrip-bar bg-secondary"
      :class="{ 'naviStrip-bar--pulse': summary.done }"
    >
      <span v-for="row in summary.rows" :key="row.level" :data-cy="`nav-${row.level}`">
        <b>{{ $t(`sumNavi.${row.level}`) }}</b>
        {{ row.level === 'crs' ? '' : row.position }} {{ row.score }} {{ row.completion }}
      </span>
      <q-btn
        flat
        round
        dense
        size="xs"
        icon="info_outline"
        :aria-label="$t('sumNavi.help')"
        data-cy="nav-help"
        @click="help = true"
      />
    </div>
    <q-dialog v-model="help">
      <q-card class="naviStrip-help bg-secondary text-white">
        <q-card-section>
          <div class="text-h6">{{ $t('sumNavi.help') }}</div>
        </q-card-section>
        <q-card-section>
          <p v-for="key in HELP" :key="key">{{ $t(`sumNavi.${key}`) }}</p>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat :label="$t('sumNavi.close')" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useSlideStore } from '../../stores/slideStore';
import { CourseFile, Json, SaveData, Score, navSummary } from '../../mediator';

const { currentSlide, quizComplete, answers } = storeToRefs(useSlideStore());

function read() {
  // Before a course has loaded there is nothing to summarise.
  try {
    return navSummary(
      Json.get(),
      Json.sections(),
      SaveData.getSaved(),
      Score.summary(CourseFile.get())[0]!,
      currentSlide.value?.txt,
    );
  } catch {
    return navSummary([], [], [], { path: [] } as never);
  }
}

const HELP = ['helpWhen', 'helpLevels', 'helpPosition', 'helpScore', 'helpComplete'];
const help = ref(false);
const summary = shallowRef(read());
// A saved answer, a new slide or the end screen can change the numbers.
watch([answers, currentSlide, quizComplete], () => {
  summary.value = read();
});
</script>

<style>
/* Centred between the corner icons; only the bar itself takes clicks. */
.naviStrip {
  position: fixed;
  top: 8px;
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  pointer-events: none;
}
.naviStrip-bar {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 4px 8px 4px 14px;
  border-radius: 16px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.5);
  font-size: 13px;
  white-space: nowrap;
  pointer-events: auto;
}
.naviStrip-help {
  max-width: min(90vw, 420px);
}
.naviStrip-bar--pulse {
  animation: naviPulse 1.2s ease-out 2;
}
@keyframes naviPulse {
  50% {
    box-shadow: 0 0 14px 4px rgba(255, 213, 0, 0.8);
  }
}
@media (prefers-reduced-motion: reduce) {
  .naviStrip-bar--pulse {
    animation: none;
  }
}
/* Too narrow for the strip (gamification PRD 3.3 defers a compact form). */
@media (max-width: 879px) {
  .naviStrip {
    display: none;
  }
}
</style>
