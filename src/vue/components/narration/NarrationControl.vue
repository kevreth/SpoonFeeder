<template>
  <div class="sf-narration" data-cy="narration">
    <q-btn
      v-if="audible"
      flat
      round
      dense
      :icon="state === 'speaking' ? 'pause' : 'play_arrow'"
      :aria-label="state === 'speaking' ? 'Pause narration' : 'Play narration'"
      data-cy="narration-toggle"
      @click="onToggle"
    />
    <q-btn
      v-if="audible"
      flat
      round
      dense
      icon="replay"
      aria-label="Replay narration"
      data-cy="narration-replay"
      @click="narrator.replay()"
    />
    <q-btn
      v-if="audible"
      flat
      round
      dense
      icon="stop"
      aria-label="Stop narration"
      data-cy="narration-stop"
      @click="narrator.cancel()"
    />
    <q-btn
      flat
      round
      dense
      icon="record_voice_over"
      aria-label="Narration settings"
      data-cy="narration-settings"
      @click="open = true"
    />
    <q-dialog v-model="open">
      <q-card dark class="sf-narration-panel" data-cy="narration-panel">
        <q-card-section>
          <div class="text-h6">Narration</div>
        </q-card-section>
        <q-card-section class="sf-narration-fields">
          <q-toggle dark color="cyan-6" v-if="!silentAccess" v-model="settings.audioOn" label="Read aloud" data-cy="setting-audio" />
          <q-select dark outlined color="cyan-6"
            v-model="settings.readAlong"
            :options="READ_ALONG"
            label="Read-along"
            data-cy="setting-readalong"
          />
          <q-select dark outlined color="cyan-6"
            v-if="!silentAccess"
            v-model="settings.voice"
            :options="voices"
            label="Voice"
            data-cy="setting-voice"
          />
          <div v-if="!silentAccess">
            <div class="text-caption">Speed: {{ settings.speed }}×</div>
            <q-slider dark color="cyan-6"
            v-model="settings.speed"
            :min="0.5"
            :max="2"
            :step="0.25"
            label
            :label-value="`${settings.speed}×`"
            aria-label="Speed"
            data-cy="setting-speed"
            />
          </div>
          <div v-if="!silentAccess">
            <div class="text-caption">Silence before reading: {{ settings.startDelay }} s</div>
            <q-slider dark color="cyan-6"
              v-model="settings.startDelay"
              :min="0"
              :max="5"
              :step="0.5"
              label
              :label-value="`${settings.startDelay} s`"
              aria-label="Silence before reading, in seconds"
              data-cy="setting-start-delay"
            />
          </div>
          <q-btn
            v-if="!silentAccess && phrase"
            outline
            label="Sync"
            aria-label="Sync the word highlight with the voice"
            data-cy="setting-sync"
            @click="openSync"
          />
          <q-select dark outlined color="cyan-6"
            v-model="settings.access"
            :options="ACCESS"
            label="Access"
            data-cy="setting-access"
          />
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Close" v-close-popup data-cy="narration-close" />
        </q-card-actions>
      </q-card>
    </q-dialog>
    <SyncDialog v-model="syncing" :phrase="phrase ?? ''" />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { ACCESS_VALUES, READ_ALONG_VALUES, activeCourseType, audioNeeded, listVoices, fetchManifest, syncPhrase } from '../../../ts/main/narration';
import { COURSE_NAME } from '../../../ts/main/dataaccess/webstorage/webStorage';
import SyncDialog from './SyncDialog.vue';
import { useNarration } from '../../composables/useNarration';

const { narrator, settings } = useNarration();
const READ_ALONG = [...READ_ALONG_VALUES];
const ACCESS = [...ACCESS_VALUES];
const open = ref(false);
const state = ref(narrator.getState());
const off = narrator.subscribe((s) => (state.value = s));
onBeforeUnmount(off);
const voices = listVoices();
// Deaf and braille-display learners are offered no audio controls (PRD-019).
const audible = computed(() => audioNeeded(activeCourseType.get(), settings.access, settings.audioOn));
const silentAccess = computed(() => settings.access === 'VISUAL' || settings.access === 'TACTILE');

// Sync is offered only where the course's voice pack has word timings.
const phrase = ref<string | null>(null);
const syncing = ref(false);
watch(open, async (isOpen) => {
  if (!isOpen) return;
  const url = `voice-packs/${COURSE_NAME.get() ?? ''}/manifest.json`;
  phrase.value = await fetchManifest(url).then(syncPhrase, () => null);
});

function openSync(): void {
  narrator.cancel();
  open.value = false;
  syncing.value = true;
}

function onToggle(): void {
  if (state.value === 'speaking') narrator.pause();
  else if (state.value === 'paused') narrator.resume();
  else void narrator.replay();
}
</script>

<style scoped>
.sf-narration {
  display: flex;
  gap: 4px;
  justify-content: flex-end;
  width: 100%;
}
.sf-narration-panel {
  background: var(--sf-color-surface);
  color: var(--sf-color-on-surface);
  border: 1px solid var(--sf-color-primary);
  min-width: min(90vw, 360px);
}
.sf-narration-fields {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
</style>
