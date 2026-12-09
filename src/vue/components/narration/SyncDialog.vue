<template>
  <q-dialog :model-value="modelValue" @update:model-value="close" @show="play">
    <q-card dark class="sf-sync" data-cy="sync-panel">
      <q-card-section>
        <div class="text-h6">Sync highlight</div>
        <p>Listen and watch. When was the highlight?</p>
        <p ref="phraseEl" class="sf-sync-phrase">{{ phrase }}</p>
        <div class="text-caption">Highlight runs {{ settings.highlightLead.toFixed(2) }} s ahead</div>
      </q-card-section>
      <q-card-actions align="center">
        <q-btn outline label="It was late" data-cy="sync-late" @click="adjust(STEP)" />
        <q-btn outline label="It was early" data-cy="sync-early" @click="adjust(-STEP)" />
        <q-btn flat label="Play again" data-cy="sync-play" @click="play" />
        <q-btn flat label="Done" data-cy="sync-done" @click="close(false)" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { createClipBackend, markSentence, markWord } from '../../../ts/main/narration';
import { COURSE_NAME } from '../../../ts/main/dataaccess/webstorage/webStorage';
import { useNarration } from '../../composables/useNarration';

const STEP = 0.05;
const LIMIT = 0.5;

const props = defineProps<{ modelValue: boolean; phrase: string }>();
const emit = defineEmits<{ 'update:modelValue': [open: boolean] }>();

const { settings } = useNarration();
const phraseEl = ref<HTMLElement | null>(null);
// Its own player, so the test never disturbs the slide's narration.
const player = createClipBackend(null, () => COURSE_NAME.get() ?? '');

function stop(): void {
  player.cancel();
  if (phraseEl.value) markSentence(phraseEl.value, null);
}

function play(): void {
  stop();
  const text = props.phrase;
  void player.speak(
    { text, role: 'text', start: 0, end: text.length },
    {
      voice: settings.voice,
      speed: settings.speed,
      lead: settings.highlightLead,
      onWord: (from, to) => {
        if (phraseEl.value) markWord(phraseEl.value, text, from, to);
      },
    },
  );
}

function adjust(by: number): void {
  const next = Math.round((settings.highlightLead + by) * 100) / 100;
  settings.highlightLead = Math.max(-LIMIT, Math.min(LIMIT, next));
  play();
}

function close(open: boolean): void {
  if (!open) stop();
  emit('update:modelValue', open);
}

onBeforeUnmount(stop);
</script>

<style scoped>
.sf-sync {
  border: 1px solid var(--sf-color-primary);
  background: var(--sf-color-surface);
  color: var(--sf-color-on-surface);
  min-width: min(90vw, 360px);
}
.sf-sync-phrase {
  font-size: 1.3em;
}
</style>
