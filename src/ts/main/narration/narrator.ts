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
  private listeners = new Set<(s: NarratorState) => void>();
  private segListeners = new Set<(seg: Segment | null) => void>();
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
  async speak(segments: Segment[]): Promise<void> {
    this.cancel();
    if (!this.backend || !this.audible() || segments.length === 0) return;
    this.last = segments;
    const my = ++this.token;
    this.set('speaking');
    for (const seg of segments) {
      if (my !== this.token) return;
      this.setCurrent(seg);
      const { voice, speed } = this.getSettings();
      try {
        await this.backend.speak(seg, { voice, speed });
      } catch {
        break;
      }
    }
    if (my === this.token) {
      this.setCurrent(null);
      this.set('idle');
    }
  }

  /** A slide appeared: read its stem (and options for choice types). */
  onSlide(slide: SpeakableSlide): Promise<void> {
    return this.speak(spokenForm(slide));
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
  }

  replay(): Promise<void> {
    return this.speak(this.last);
  }

  /** Stop speech now (Continue, slide change, or the learner pressing stop). */
  cancel(): void {
    this.token++;
    if (this.current) this.setCurrent(null);
    this.backend?.cancel();
    if (this.state !== 'idle') this.set('idle');
  }
}
