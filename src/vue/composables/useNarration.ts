import { reactive, watch } from 'vue';
import {
  Narrator,
  createWebSpeechBackend,
  effectiveSettings,
  loadSettings,
  saveSettings,
  courseOverrides,
  type LearnerSettings,
} from '../../ts/main/narration';

/**
 * The shared narrator and learner settings (PRD-014, PRD-018). Settings are
 * reactive and persisted locally; with audio off (the default) nothing is
 * created, loaded or spoken.
 */
const settings = reactive<LearnerSettings>(loadSettings(localStorage));

watch(settings, (s) => saveSettings(localStorage, { ...s }), { deep: true });

const narrator = new Narrator(createWebSpeechBackend() ?? null, () =>
  effectiveSettings({ ...settings }, courseOverrides.get()),
);

export function useNarration() {
  return {
    narrator,
    settings,
  };
}
