import {
  ACCESS_VALUES,
  DEFAULT_SETTINGS,
  READ_ALONG_VALUES,
  type CourseOverrides,
  type LearnerSettings,
} from './types';

/** Minimal key/value store so the module runs under Vitest without a browser. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const SETTINGS_KEY = 'narrationSettings';

/** Parse stored settings, falling back to defaults for anything missing or invalid. */
export function parseSettings(raw: string | null): LearnerSettings {
  if (!raw) return { ...DEFAULT_SETTINGS };
  let obj: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return { ...DEFAULT_SETTINGS };
    obj = parsed as Record<string, unknown>;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
  const d = DEFAULT_SETTINGS;
  const speed = typeof obj.speed === 'number' && obj.speed >= 0.5 && obj.speed <= 2 ? obj.speed : d.speed;
  const startDelay =
    typeof obj.startDelay === 'number' && obj.startDelay >= 0 && obj.startDelay <= 10 ? obj.startDelay : d.startDelay;
  const highlightLead =
    typeof obj.highlightLead === 'number' && Math.abs(obj.highlightLead) <= 0.5 ? obj.highlightLead : d.highlightLead;
  return {
    startDelay,
    highlightLead,
    audioOn: typeof obj.audioOn === 'boolean' ? obj.audioOn : d.audioOn,
    readAlong: READ_ALONG_VALUES.includes(obj.readAlong as never) ? (obj.readAlong as LearnerSettings['readAlong']) : d.readAlong,
    voice: typeof obj.voice === 'string' ? obj.voice : d.voice,
    speed,
    access: ACCESS_VALUES.includes(obj.access as never) ? (obj.access as LearnerSettings['access']) : d.access,
  };
}

export function loadSettings(store: KeyValueStore): LearnerSettings {
  return parseSettings(store.getItem(SETTINGS_KEY));
}

export function saveSettings(store: KeyValueStore, s: LearnerSettings): void {
  store.setItem(SETTINGS_KEY, JSON.stringify(s));
}

/** Course overrides win for everything except `access`, which is the learner's alone. */
export function effectiveSettings(
  learner: LearnerSettings,
  overrides: CourseOverrides & { access?: unknown } = {},
): LearnerSettings {
  const { access: _ignored, ...rest } = overrides;
  void _ignored;
  const defined = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined));
  return { ...learner, ...defined, access: learner.access };
}
