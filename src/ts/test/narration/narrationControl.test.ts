import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { execSync } from 'node:child_process';
import NarrationControl from '../../../vue/components/narration/NarrationControl.vue';
import { useNarration } from '../../../vue/composables/useNarration';

const slot = { template: '<div><slot/></div>' };
const stubs = {
  'q-btn': { props: ['ariaLabel'], template: '<button :aria-label="ariaLabel" @click="$emit(\'click\')"><slot/></button>' },
  'q-dialog': slot,
  'q-card': slot,
  'q-card-section': slot,
  'q-card-actions': slot,
  'q-toggle': true,
  'q-select': true,
  'q-slider': true,
};
const directives = { 'close-popup': {} };

describe('NarrationControl', () => {
  it('shows only the settings button while audio is off', () => {
    const { settings } = useNarration();
    settings.audioOn = false;
    const w = mount(NarrationControl, { global: { stubs, directives } });
    expect(w.find('[data-cy="narration-settings"]').exists()).toBe(true);
    expect(w.find('[data-cy="narration-stop"]').exists()).toBe(false);
  });
  it('shows labelled play, replay and stop buttons when audio is on', async () => {
    const { settings } = useNarration();
    settings.audioOn = true;
    const w = mount(NarrationControl, { global: { stubs, directives } });
    for (const label of ['Play narration', 'Replay narration', 'Stop narration'])
      expect(w.find(`[aria-label="${label}"]`).exists()).toBe(true);
    settings.audioOn = false;
  });
});

describe('no audio files in the repository (PRD-018 T-470)', () => {
  // The two answer-feedback chimes under public/resources/audio are not narration.
  it('tracks no narration clips or course audio', () => {
    const files = execSync('git ls-files', { encoding: 'utf8' }).split('\n');
    expect(files.filter((f) => !f.startsWith('public/resources/audio/') && !/^voice\/narrators\/[^/]+\/reference\.wav$/.test(f) && /\.(mp3|ogg|opus|wav|m4a|aac|flac)$/i.test(f))).toEqual([]);
  });
});
