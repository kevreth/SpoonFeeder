/** Narration types (PRD-014, PRD-018). Framework-agnostic: no Vue, no globals. */

export type Access = 'STANDARD' | 'AUDIO' | 'VISUAL' | 'TACTILE';
export const ACCESS_VALUES: readonly Access[] = ['STANDARD', 'AUDIO', 'VISUAL', 'TACTILE'];

export type ReadAlong = 'OFF' | 'SENTENCE' | 'WORD' | 'SYLLABLE';
export const READ_ALONG_VALUES: readonly ReadAlong[] = ['OFF', 'SENTENCE', 'WORD', 'SYLLABLE'];

export type CourseType = 'ADULT' | 'CHILD' | 'LANGUAGE' | 'READING';
export const COURSE_TYPES: readonly CourseType[] = ['ADULT', 'CHILD', 'LANGUAGE', 'READING'];

export type SegmentRole = 'text' | 'announce' | 'option' | 'explanation' | 'verdict' | 'prompt';

/** One utterance. `start`/`end` are character offsets into the displayed text, or -1 for none. */
export interface Segment {
  text: string;
  role: SegmentRole;
  lang?: string;
  start: number;
  end: number;
}

export interface LearnerSettings {
  audioOn: boolean;
  readAlong: ReadAlong;
  voice: string;
  speed: number;
  /** Seconds of silence before a new slide is read. */
  startDelay: number;
  /** Seconds the word highlight runs ahead of the audio clock, set per device. */
  highlightLead: number;
  access: Access;
}

/** Course-level overrides: every setting except `access`. */
export type CourseOverrides = Partial<Omit<LearnerSettings, 'access'>>;

export const DEFAULT_SETTINGS: LearnerSettings = {
  audioOn: true,
  readAlong: 'WORD',
  voice: '',
  speed: 1,
  startDelay: 1,
  highlightLead: 0.15,
  access: 'STANDARD',
};

/** A speech engine. `speak` resolves when the utterance ends or is cancelled. */
export interface SpeechBackend {
  speak(
    segment: Segment,
    opts: {
      voice: string;
      speed: number;
      /** Seconds to report each word early. */
      lead?: number;
      /** Called with each word's character offsets in the segment, where timings exist. */
      onWord?: (from: number, to: number) => void;
    },
  ): Promise<void>;
  pause(): void;
  resume(): void;
  cancel(): void;
}
