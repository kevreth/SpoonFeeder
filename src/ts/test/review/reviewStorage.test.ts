import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { muteConsoleError } from '../support/console';
import { appendReviewRecord, getReviewRecords, getMostRecentRecord, saveDraftState, getDraftState, clearDraftState } from '../../main/review/reviewStorage';
import type { ReviewRecord, ReviewDraftState } from '../../main/review/reviewTypes';

// reviewStorage imports localAsync from storageInit which uses the real localStorage.
// We can't easily swap the adapter without dependency injection.
// These tests verify the module's logic using localStorage directly (jsdom provides it).

const COURSE = 'test-course';

function makeRecord(scopeKey: string, correct = 3, total = 5): ReviewRecord {
  return {
    scopeKey,
    scopeType: 'lesson',
    unitIndex: 0,
    unitName: 'Unit 1',
    lessonIndex: 0,
    lessonName: 'Lesson 1',
    reviewType: 'focused',
    date: 1000000,
    correct,
    total,
  };
}

function makeDraft(): ReviewDraftState {
  return {
    scopeKey: 'u0_l0',
    scopeType: 'lesson',
    unitIndex: 0,
    unitName: 'Unit 1',
    lessonIndex: 0,
    lessonName: 'Lesson 1',
    reviewType: 'focused',
    slides: [{ sourceTxt: 'question 1' }],
    currentIndex: 0,
    results: [],
  };
}

describe('reviewStorage (integration via real localStorage in jsdom)', () => {
  afterEach(() => vi.restoreAllMocks());
  beforeEach(() => {
    localStorage.clear();
  });

  it('appendReviewRecord persists and getReviewRecords retrieves', async () => {
    const record = makeRecord('u0_l0');
    await appendReviewRecord(record, COURSE);
    const all = await getReviewRecords(COURSE);
    expect(all).toHaveLength(1);
    expect(all[0].scopeKey).toBe('u0_l0');
    expect(all[0].correct).toBe(3);
  });

  it('appendReviewRecord appends (does not overwrite)', async () => {
    await appendReviewRecord(makeRecord('u0_l0', 3, 5), COURSE);
    await appendReviewRecord(makeRecord('u0_l0', 4, 5), COURSE);
    const all = await getReviewRecords(COURSE);
    expect(all).toHaveLength(2);
  });

  it('getMostRecentRecord returns the last record for a scope', async () => {
    await appendReviewRecord(makeRecord('u0_l0', 2, 5), COURSE);
    await appendReviewRecord(makeRecord('u0_l0', 5, 5), COURSE);
    await appendReviewRecord(makeRecord('u1', 1, 3), COURSE);

    const recent = await getMostRecentRecord('u0_l0', COURSE);
    expect(recent).toBeDefined();
    expect(recent!.correct).toBe(5); // second record

    const unitRecent = await getMostRecentRecord('u1', COURSE);
    expect(unitRecent!.correct).toBe(1);
  });

  it('getMostRecentRecord returns undefined for unknown scope', async () => {
    const result = await getMostRecentRecord('u99', COURSE);
    expect(result).toBeUndefined();
  });

  it('getReviewRecords returns empty array when no records exist', async () => {
    const all = await getReviewRecords(COURSE);
    expect(all).toHaveLength(0);
  });

  it('saveDraftState and getDraftState round-trip the draft', async () => {
    const draft = makeDraft();
    await saveDraftState(draft, COURSE);
    const retrieved = await getDraftState(COURSE);
    expect(retrieved).toBeDefined();
    expect(retrieved!.scopeKey).toBe('u0_l0');
    expect(retrieved!.slides).toHaveLength(1);
    expect(retrieved!.slides[0].sourceTxt).toBe('question 1');
  });

  it('clearDraftState removes the draft', async () => {
    await saveDraftState(makeDraft(), COURSE);
    await clearDraftState(COURSE);
    const retrieved = await getDraftState(COURSE);
    expect(retrieved).toBeUndefined();
  });

  it('getDraftState returns undefined when no draft exists', async () => {
    const result = await getDraftState(COURSE);
    expect(result).toBeUndefined();
  });

  it('review records for different courses are isolated', async () => {
    await appendReviewRecord(makeRecord('u0_l0'), 'course-a');
    const aRecords = await getReviewRecords('course-a');
    const bRecords = await getReviewRecords('course-b');
    expect(aRecords).toHaveLength(1);
    expect(bRecords).toHaveLength(0);
  });
});

describe('schedule storage (srs_<course>)', () => {
  beforeEach(() => localStorage.clear());
  const e = (key: string, box = 1) => ({ key, box, streak: 1, lastSeen: 1, due: 2 });

  it('round-trips through Zod validation', async () => {
    const { saveSchedule, getSchedule } = await import('../../main/review/reviewStorage');
    await saveSchedule({ a: e('a') }, COURSE);
    expect(await getSchedule(COURSE)).toEqual({ a: e('a') });
  });
  it('missing data reads as an empty store', async () => {
    const { getSchedule } = await import('../../main/review/reviewStorage');
    expect(await getSchedule(COURSE)).toEqual({});
  });
  it('corrupt data falls back to an empty store', async () => {
    muteConsoleError();
    const { getSchedule } = await import('../../main/review/reviewStorage');
    localStorage.setItem(`srs_${COURSE}`, '{not json');
    expect(await getSchedule(COURSE)).toEqual({});
    localStorage.setItem(`srs_${COURSE}`, JSON.stringify({ version: 1, data: { a: { key: 'a', box: 99 } } }));
    expect(await getSchedule(COURSE)).toEqual({});
  });
  it('rejects invalid entries on write', async () => {
    const { saveSchedule } = await import('../../main/review/reviewStorage');
    await expect(saveSchedule({ a: { ...e('a'), box: 9 } }, COURSE)).rejects.toThrow();
  });
  it('clearSchedule removes the key', async () => {
    const { saveSchedule, clearSchedule, getSchedule } = await import('../../main/review/reviewStorage');
    await saveSchedule({ a: e('a') }, COURSE);
    await clearSchedule(COURSE);
    expect(await getSchedule(COURSE)).toEqual({});
  });
  it('updateSchedule serialises concurrent updates without losing any', async () => {
    const { updateSchedule, getSchedule } = await import('../../main/review/reviewStorage');
    await Promise.all(
      ['a', 'b', 'c', 'd'].map((k) => updateSchedule(COURSE, (s) => ({ ...s, [k]: e(k) }))),
    );
    expect(Object.keys(await getSchedule(COURSE)).sort()).toEqual(['a', 'b', 'c', 'd']);
  });
  it('updateSchedule does not write an empty store when nothing is stored', async () => {
    const { updateSchedule } = await import('../../main/review/reviewStorage');
    await updateSchedule(COURSE, (s) => s);
    expect(localStorage.getItem(`srs_${COURSE}`)).toBeNull();
  });
  it('updateSchedule still persists an emptied store (pruned to nothing)', async () => {
    const { updateSchedule, getSchedule } = await import('../../main/review/reviewStorage');
    await updateSchedule(COURSE, (s) => ({ ...s, a: e('a') }));
    await updateSchedule(COURSE, () => ({}));
    expect(await getSchedule(COURSE)).toEqual({});
    expect(localStorage.getItem(`srs_${COURSE}`)).not.toBeNull();
  });
  it('review records accept the due scope', async () => {
    const { appendReviewRecord, getReviewRecords } = await import('../../main/review/reviewStorage');
    await appendReviewRecord({ ...makeRecord('due'), scopeType: 'due' }, COURSE);
    expect((await getReviewRecords(COURSE))[0].scopeType).toBe('due');
  });
  it('existing stored review records still validate', async () => {
    const { getReviewRecords } = await import('../../main/review/reviewStorage');
    localStorage.setItem(`reviews_${COURSE}`, JSON.stringify({ version: 1, data: [makeRecord('u0')] }));
    expect(await getReviewRecords(COURSE)).toHaveLength(1);
  });
});
