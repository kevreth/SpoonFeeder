import { audioNeeded } from './audioNeeded';
import { explanationForm, spokenForm, type SpeakableSlide } from './spoken';
import type { CourseType, LearnerSettings, Segment, SpeechBackend } from './types';

export const VERDICT_TEXT = { right: 'Correct.', wrong: 'Incorrect.' };
export const PROMPT_TEXT = 'Press Continue to go on.';

export type NarratorState = 'idle' | 'speaking' | 'paused';

/**
 * Narration state machine (PRD-018). It only ever speaks; it never advances a
 * slide, delays Continue or blocks the learner. A missing backend is silent.
 */
export class Narrator {
  private state: NarratorState = 'idle';
  private token = 0;
  private last: Segment[] = [];
  /** Set while the silence before a slide is running or held by pause. */
  private silence: { elapsed: boolean; go: () => void } | null = null;
  private listeners = new Set<(s: NarratorState) => void>();
  private segListeners = new Set<(seg: Segment | null) => void>();
  private wordListeners = new Set<(seg: Segment, from: number, to: number) => void>();
  /** The segment currently being spoken, for read-along. */
  current: Segment | null = null;

  constructor(
    private backend: SpeechBackend | null,
    private getSettings: () => LearnerSettings,
    private getCourseType: () => CourseType = () => 'ADULT',
  ) {}

  getState(): NarratorState {
    return this.state;
  }

  subscribe(fn: (s: NarratorState) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Notified with the segment about to be spoken, and null when speech ends. */
  onSegment(fn: (seg: Segment | null) => void): () => void {
    this.segListeners.add(fn);
    return () => this.segListeners.delete(fn);
  }

  /** Notified as each word is spoken, where the voice has word timings. */
  onWord(fn: (seg: Segment, from: number, to: number) => void): () => void {
    this.wordListeners.add(fn);
    return () => this.wordListeners.delete(fn);
  }

  private setCurrent(seg: Segment | null): void {
    this.current = seg;
    this.segListeners.forEach((fn) => fn(seg));
  }

  private set(s: NarratorState): void {
    this.state = s;
    this.listeners.forEach((fn) => fn(s));
  }

  /** ADR-032: whether this learner on this course gets audio at all. */
  audible(): boolean {
    const { access, audioOn } = this.getSettings();
    return audioNeeded(this.getCourseType(), access, audioOn);
  }

  /** Speak segments in order, cancelling whatever was speaking. No-op when no audio is due. */
  async speak(segments: Segment[], delay = 0): Promise<void> {
    this.cancel();
    if (!this.backend || !this.audible() || segments.length === 0) return;
    this.last = segments;
    const my = ++this.token;
    this.set('speaking');
    if (delay > 0) {
      await this.wait(delay);
      if (my !== this.token) return;
    }
    for (const seg of segments) {
      if (my !== this.token) return;
      this.setCurrent(seg);
      const { voice, speed, highlightLead } = this.getSettings();
      try {
        await this.backend.speak(seg, {
          voice,
          speed,
          lead: highlightLead,
          onWord: (from, to) => {
            if (my === this.token) this.wordListeners.forEach((fn) => fn(seg, from, to));
          },
        });
      } catch {
        break;
      }
    }
    if (my === this.token) {
      this.setCurrent(null);
      this.set('idle');
    }
  }

  private wait(seconds: number): Promise<void> {
    return new Promise((resolve) => {
      const silence = {
        elapsed: false,
        go: () => {
          this.silence = null;
          resolve();
        },
      };
      this.silence = silence;
      setTimeout(() => {
        silence.elapsed = true;
        if (this.silence === silence && this.state !== 'paused') silence.go();
      }, seconds * 1000);
    });
  }

  /** A slide appeared: after a short silence, read its stem (and options). */
  onSlide(slide: SpeakableSlide): Promise<void> {
    return this.speak(spokenForm(slide), this.getSettings().startDelay);
  }

  /**
   * An answer was given. Wrong: read the explanation (stoppable). Correct:
   * silent for sighted learners; `AUDIO` learners hear the verdict and a prompt.
   */
  onAnswer(slide: SpeakableSlide, correct: boolean): Promise<void> {
    const audio = this.getSettings().access === 'AUDIO';
    const segs: Segment[] = [];
    if (audio) segs.push({ text: correct ? VERDICT_TEXT.right : VERDICT_TEXT.wrong, role: 'verdict', start: -1, end: -1 });
    if (!correct) segs.push(...explanationForm(slide));
    if (audio) segs.push({ text: PROMPT_TEXT, role: 'prompt', start: -1, end: -1 });
    return this.speak(segs);
  }

  pause(): void {
    if (this.state !== 'speaking') return;
    this.backend?.pause();
    this.set('paused');
  }

  resume(): void {
    if (this.state !== 'paused') return;
    this.backend?.resume();
    this.set('speaking');
    if (this.silence?.elapsed) this.silence.go();
  }

  replay(): Promise<void> {
    return this.speak(this.last);
  }

  /** Stop speech now (Continue, slide change, or the learner pressing stop). */
  cancel(): void {
    this.token++;
    this.silence?.go();
    if (this.current) this.setCurrent(null);
    this.backend?.cancel();
    if (this.state !== 'idle') this.set('idle');
  }
}
