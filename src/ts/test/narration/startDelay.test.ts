import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_SETTINGS,
  Narrator,
  parseCourseOverrides,
  parseSettings,
  type LearnerSettings,
  type SpeechBackend,
} from '../../main/narration';

const slide = { type: 'info', txt: 'Hello.' };
const backend = (): SpeechBackend => ({
  speak: vi.fn(() => Promise.resolve()),
  pause: vi.fn(),
  resume: vi.fn(),
  cancel: vi.fn(),
});
const on = (extra: Partial<LearnerSettings> = {}) => () => ({ ...DEFAULT_SETTINGS, audioOn: true, ...extra });

describe('silence before a slide is read', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('is one second by default', async () => {
    const b = backend();
    void new Narrator(b, on()).onSlide(slide);
    await vi.advanceTimersByTimeAsync(999);
    expect(b.speak).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(b.speak).toHaveBeenCalledTimes(1);
  });

  it('follows the setting, and none means at once', async () => {
    const b = backend();
    void new Narrator(b, on({ startDelay: 0 })).onSlide(slide);
    expect(b.speak).toHaveBeenCalledTimes(1);
    const c = backend();
    void new Narrator(c, on({ startDelay: 3 })).onSlide(slide);
    await vi.advanceTimersByTimeAsync(2999);
    expect(c.speak).not.toHaveBeenCalled();
  });

  it('cancel during the silence speaks nothing; pause holds it until resume', async () => {
    const b = backend();
    const n = new Narrator(b, on());
    void n.onSlide(slide);
    n.cancel();
    await vi.advanceTimersByTimeAsync(2000);
    expect(b.speak).not.toHaveBeenCalled();
    void n.onSlide(slide);
    n.pause();
    await vi.advanceTimersByTimeAsync(2000);
    expect(b.speak).not.toHaveBeenCalled();
    n.resume();
    await vi.advanceTimersByTimeAsync(0);
    expect(b.speak).toHaveBeenCalledTimes(1);
  });

  it('does not apply to replay', async () => {
    const b = backend();
    const n = new Narrator(b, on());
    void n.onSlide(slide);
    await vi.advanceTimersByTimeAsync(1000);
    void n.replay();
    expect(b.speak).toHaveBeenCalledTimes(2);
  });

  it('is stored, bounded and overridable by a course', () => {
    expect(parseSettings(JSON.stringify({ startDelay: 2.5 })).startDelay).toBe(2.5);
    expect(parseSettings(JSON.stringify({ startDelay: -1 })).startDelay).toBe(1);
    expect(parseCourseOverrides({ start_delay: 0 }, 'c')).toEqual({ startDelay: 0 });
    expect(() => parseCourseOverrides({ start_delay: 11 }, 'c')).toThrow('start_delay');
  });
});
