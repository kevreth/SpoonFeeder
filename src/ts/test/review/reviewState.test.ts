import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { muteConsoleError } from '../support/console';
import { Course, Unit, Lesson, Module } from '../../main/course/courseData/course';
import {
  getHighestReachedIndex, setHighestReachedIndex, reconcileHighestReached,
} from '../../main/review/reviewStorage';
import { buildDraft, restoreDraft, describeDraft } from '../../main/review/reviewDraft';
import { buildBoundaryMap } from '../../main/review/reviewExtractor';
import { serializeSlides, vocabToMcForReview } from '../../main/review/reviewSelector';
import { scheduleKeyFor } from '../../main/review/scheduleKeys';
import { restoredFloor } from '../../main/review/scheduleService';
import { Json } from '../../main/dataaccess/saveData/saveFile';
import { getInstance } from '../../main/slidetype/misc/slideFactory';
import { DUE_BOUNDARY } from '../../main/review/reviewTypes';
import type { SlideInterface } from '../../main/slide/slideInterface';
import type { SaveData } from '../../main/dataaccess/saveData/saveData';

const C = 'state-course';
const key = `highest_reached_${C}`;

describe('highest reached index (durable)', () => {
  afterEach(() => vi.restoreAllMocks());
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

  it('is -1 when nothing has been reached', () => {
    expect(getHighestReachedIndex(C)).toBe(-1);
  });
  it('persists in localStorage and survives a new session', () => {
    setHighestReachedIndex(12, C);
    sessionStorage.clear(); // new browser session
    expect(getHighestReachedIndex(C)).toBe(12);
    expect(JSON.parse(localStorage.getItem(key) as string)).toEqual({ version: 1, data: 12 });
  });
  it('only ever increases', () => {
    setHighestReachedIndex(10, C);
    setHighestReachedIndex(4, C);
    expect(getHighestReachedIndex(C)).toBe(10);
    setHighestReachedIndex(11, C);
    expect(getHighestReachedIndex(C)).toBe(11);
  });
  it('falls back to -1 on corrupt data', () => {
    muteConsoleError();
    localStorage.setItem(key, '{oops');
    expect(getHighestReachedIndex(C)).toBe(-1);
    localStorage.setItem(key, JSON.stringify({ version: 1, data: 'x' }));
    expect(getHighestReachedIndex(C)).toBe(-1);
  });
  it('honours a legacy sessionStorage value and persists it on reconcile', () => {
    sessionStorage.setItem(key, '7');
    expect(getHighestReachedIndex(C)).toBe(7);
    reconcileHighestReached(C, -1);
    sessionStorage.clear();
    expect(getHighestReachedIndex(C)).toBe(7);
  });
  it('reconcile raises to the restored position but never lowers', () => {
    reconcileHighestReached(C, 20);
    expect(getHighestReachedIndex(C)).toBe(20);
    reconcileHighestReached(C, 5);
    expect(getHighestReachedIndex(C)).toBe(20);
  });
  it('reconcile with nothing known writes nothing', () => {
    reconcileHighestReached(C, -1);
    expect(localStorage.getItem(key)).toBeNull();
  });
});

describe('restoredFloor', () => {
  const save = (txt: string, cont: boolean) => ({ txt, result: '', ts: '', cont }) as unknown as SaveData;
  beforeEach(() => {
    Json.set([{ txt: 'a' }, { txt: 'b' }, { txt: 'c' }] as unknown as SlideInterface[]);
  });
  it('is the last saved slide, or the next once continued', () => {
    expect(restoredFloor([save('a', true), save('b', false)])).toBe(1);
    expect(restoredFloor([save('a', true), save('b', true)])).toBe(2);
  });
  it('is -1 with no saves or an unknown slide', () => {
    expect(restoredFloor([])).toBe(-1);
    expect(restoredFloor([save('zzz', true)])).toBe(-1);
  });
});

const raw = (txt: string, extra: Record<string, unknown> = {}) =>
  ({ type: 'mc', txt, ans: 'a', o: ['a', 'b'], isExercise: true, list: {}, set: [], ...extra }) as unknown as SlideInterface;

function course(exercises: SlideInterface[]): Course {
  const c = new Course();
  const u = new Unit();
  const l = new Lesson();
  l.name = 'Planets';
  const m = new Module();
  m.name = 'm';
  m.inst = [];
  m.exercises = exercises;
  l.modules = [m];
  u.lessons = [l];
  c.units = [u];
  return c;
}

function instance(txt: string): SlideInterface {
  const s = getInstance('mc');
  s.setProperties(raw(txt));
  return s;
}

describe('review drafts', () => {
  const live = course([raw('Q1'), raw('Q2'), raw('Q3')]);
  const lesson = buildBoundaryMap(live).find((b) => b.scopeType === 'lesson')!;

  it('round-trips a lesson session with its index and results', () => {
    const slides = [instance('Q1'), instance('Q2'), instance('Q3')];
    const results = [{ slideTxt: 'Q1', correct: 1, total: 1 }];
    const draft = buildDraft(lesson, 'focused', slides, 1, results);
    const restored = restoreDraft(draft, live)!;
    expect(restored.slides.map((s) => s.txt)).toEqual(['Q1', 'Q2', 'Q3']);
    expect(restored.currentIndex).toBe(1);
    expect(restored.results).toEqual(results);
    expect(restored.boundary.scopeKey).toBe(lesson.scopeKey);
  });

  it('an index past the end means every slide was answered', () => {
    const draft = buildDraft(lesson, 'focused', [instance('Q1')], 1, []);
    expect(restoreDraft(draft, live)!.currentIndex).toBe(1);
  });

  it('restores Due sessions, including synthesised vocab keyed by term', () => {
    const vocab = { type: 'vocab', txt: '', list: { a: '1', b: '2', c: '3', d: '4', e: '5' } } as unknown as SlideInterface;
    const synthesised = vocabToMcForReview(vocab, (x) => [...x])[0];
    const draft = buildDraft(DUE_BOUNDARY, 'focused', [instance('Q1'), synthesised], 0, []);
    const restored = restoreDraft(draft, live)!;
    expect(restored.boundary.scopeType).toBe('due');
    expect(scheduleKeyFor(restored.slides[0])).toBe('Q1');
    expect(scheduleKeyFor(restored.slides[1])).toBe(`vocab:${synthesised.txt}`);
  });

  it('is stale (null) when a slide no longer exists', () => {
    const draft = buildDraft(lesson, 'focused', [instance('Q1'), instance('Gone')], 0, []);
    expect(restoreDraft(draft, live)).toBeNull();
  });
  it('is stale when the scope no longer exists', () => {
    const draft = { ...buildDraft(lesson, 'focused', [instance('Q1')], 0, []), scopeKey: 'u9_l9' };
    expect(restoreDraft(draft, live)).toBeNull();
  });
  it('serialises course slides by sourceTxt only', () => {
    expect(serializeSlides([instance('Q1')])).toEqual([{ sourceTxt: 'Q1' }]);
  });
  it('describes scopes for the prompt', () => {
    const base = buildDraft(lesson, 'focused', [instance('Q1')], 0, []);
    expect(describeDraft(base)).toBe('Lesson 1 — Planets');
    expect(describeDraft({ ...base, scopeType: 'due' })).toContain('ready for another look');
    expect(describeDraft({ ...base, scopeType: 'course' })).toBe('the full course');
  });
});
