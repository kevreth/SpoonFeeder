import { reactive, watch } from 'vue';
import {
  Narrator,
  createClipBackend,
  createWebSpeechBackend,
  effectiveSettings,
  loadSettings,
  saveSettings,
  activeCourseType,
  courseOverrides,
  type LearnerSettings,
} from '../../ts/main/narration';
import { COURSE_NAME } from '../../ts/main/dataaccess/webstorage/webStorage';

/**
 * The shared narrator and learner settings (PRD-014, PRD-018). Settings are
 * reactive and persisted locally; with audio off (the default) nothing is
 * created, loaded or spoken.
 */
const settings = reactive<LearnerSettings>(loadSettings(localStorage));

watch(settings, (s) => saveSettings(localStorage, { ...s }), { deep: true });

const narrator = new Narrator(
  createClipBackend(createWebSpeechBackend(), () => COURSE_NAME.get() ?? ''),
  () => effectiveSettings({ ...settings }, courseOverrides.get()),
  () => activeCourseType.get(),
);

export function useNarration() {
  return {
    narrator,
    settings,
  };
}
