import type { Segment, SpeechBackend } from './types';

interface SynthLike {
  speak(u: unknown): void;
  cancel(): void;
  pause(): void;
  resume(): void;
  getVoices(): Array<{ name: string; lang: string }>;
}

/** On-device speech (Web Speech API). Returns null when the platform has none. */
export function createWebSpeechBackend(
  synth: SynthLike | undefined = (globalThis as unknown as { speechSynthesis?: SynthLike }).speechSynthesis,
  Utterance: (new (text: string) => Record<string, unknown>) | undefined = (
    globalThis as unknown as { SpeechSynthesisUtterance?: new (text: string) => Record<string, unknown> }
  ).SpeechSynthesisUtterance,
): SpeechBackend | null {
  if (!synth || !Utterance) return null;
  return {
    speak(seg: Segment, opts) {
      return new Promise<void>((resolve) => {
        const u = new Utterance(seg.text);
        u.rate = opts.speed;
        if (seg.lang) u.lang = seg.lang;
        const v = synth.getVoices().find((x) => x.name === opts.voice);
        if (v) u.voice = v;
        u.onend = () => resolve();
        u.onerror = () => resolve();
        synth.speak(u);
      });
    },
    pause: () => synth.pause(),
    resume: () => synth.resume(),
    cancel: () => synth.cancel(),
  };
}

export function listVoices(
  synth: SynthLike | undefined = (globalThis as unknown as { speechSynthesis?: SynthLike }).speechSynthesis,
): string[] {
  return synth ? synth.getVoices().map((v) => v.name) : [];
}
