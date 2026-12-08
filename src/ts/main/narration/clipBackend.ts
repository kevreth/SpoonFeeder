import type { Segment, SpeechBackend } from './types';

/** The pack's text file: written segment text to clip file name (ADR-032). */
export interface VoiceManifest {
  clips: Record<string, string>;
}

export interface ClipPlayer {
  playbackRate: number;
  onended: unknown;
  onerror: unknown;
  play(): Promise<void>;
  pause(): void;
}

/** Options are shown shuffled, so the number and the answer are separate clips. */
export function splitOption(seg: Segment): string[] {
  const m = seg.role === 'option' ? /^(\d+\.) (.+)$/.exec(seg.text) : null;
  return m ? [m[1] as string, m[2] as string] : [seg.text];
}

async function fetchManifest(url: string): Promise<VoiceManifest> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return (await res.json()) as VoiceManifest;
}

/**
 * Play a course's generated clips; anything the pack lacks goes to `fallback`.
 * The manifest is fetched on the first use, so audio off loads nothing.
 */
export function createClipBackend(
  fallback: SpeechBackend | null,
  getCourse: () => string,
  load: (url: string) => Promise<VoiceManifest> = fetchManifest,
  makePlayer: (src: string) => ClipPlayer = (src) => new Audio(src),
): SpeechBackend {
  const packs = new Map<string, Promise<VoiceManifest | null>>();
  let generation = 0;
  let current: { player: ClipPlayer; done: () => void } | null = null;

  function pack(course: string): Promise<VoiceManifest | null> {
    let p = packs.get(course);
    if (!p) {
      p = load(`voice-packs/${course}/manifest.json`).catch(() => null);
      packs.set(course, p);
    }
    return p;
  }

  /** Resolves true when the clip ended or was cancelled, false if it cannot play. */
  function play(src: string, speed: number): Promise<boolean> {
    return new Promise((resolve) => {
      const player = makePlayer(src);
      const finish = (ok: boolean) => {
        current = null;
        resolve(ok);
      };
      player.playbackRate = speed;
      player.onended = () => finish(true);
      player.onerror = () => finish(false);
      current = { player, done: () => finish(true) };
      player.play().catch(() => finish(false));
    });
  }

  return {
    async speak(seg, opts) {
      const mine = generation;
      const course = getCourse();
      const manifest = await pack(course);
      if (mine !== generation) return;
      const files = splitOption(seg).map((t) => manifest?.clips[t]);
      if (files.every((f) => f !== undefined)) {
        let ok = true;
        for (const file of files) {
          ok = await play(`voice-packs/${course}/${file}`, opts.speed);
          if (mine !== generation) return;
          if (!ok) break;
        }
        if (ok) return;
      }
      await fallback?.speak(seg, opts);
    },
    pause() {
      current?.player.pause();
      fallback?.pause();
    },
    resume() {
      void current?.player.play();
      fallback?.resume();
    },
    cancel() {
      generation++;
      current?.player.pause();
      current?.done();
      fallback?.cancel();
    },
  };
}
