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

/** Call `go` at the learner's next click or key press; returns a way to stop waiting. */
function onGesture(go: () => void): () => void {
  const events = ['pointerdown', 'keydown'];
  const stop = () => events.forEach((e) => document.removeEventListener(e, run, true));
  const run = () => {
    stop();
    go();
  };
  events.forEach((e) => document.addEventListener(e, run, true));
  return stop;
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
  whenAllowed: (go: () => void) => () => void = onGesture,
): SpeechBackend {
  const packs = new Map<string, Promise<VoiceManifest | null>>();
  let generation = 0;
  let current: { player: ClipPlayer; done: () => void } | null = null;
  let abandonWait: (() => void) | null = null;

  function pack(course: string): Promise<VoiceManifest | null> {
    let p = packs.get(course);
    if (!p) {
      p = load(`voice-packs/${course}/manifest.json`).catch(() => null);
      packs.set(course, p);
    }
    return p;
  }

  /** Resolves when the learner interacts, or when speech is cancelled. */
  function interaction(): Promise<void> {
    return new Promise((resolve) => {
      const stop = whenAllowed(() => {
        abandonWait = null;
        resolve();
      });
      abandonWait = () => {
        abandonWait = null;
        stop();
        resolve();
      };
    });
  }

  /** `ok` when the clip ended or was cancelled; `blocked` by autoplay rules; else `failed`. */
  function play(src: string, speed: number): Promise<'ok' | 'blocked' | 'failed'> {
    return new Promise((resolve) => {
      const player = makePlayer(src);
      const finish = (result: 'ok' | 'blocked' | 'failed') => {
        if (current?.player === player) current = null;
        resolve(result);
      };
      player.playbackRate = speed;
      player.onended = () => finish('ok');
      player.onerror = () => finish('failed');
      current = { player, done: () => finish('ok') };
      player.play().catch((e: Error) => finish(e.name === 'NotAllowedError' ? 'blocked' : 'failed'));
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
          const src = `voice-packs/${course}/${file}`;
          let result = await play(src, opts.speed);
          // The clip exists: wait to be allowed rather than use the device voice.
          if (result === 'blocked' && mine === generation) {
            await interaction();
            if (mine !== generation) return;
            result = await play(src, opts.speed);
          }
          if (mine !== generation) return;
          ok = result === 'ok';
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
      abandonWait?.();
      fallback?.cancel();
    },
  };
}
