import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import InfoExercise from '../../../vue/components/exercise/InfoExercise.vue';
import messages from '../../../i18n';
import { INFO } from '../../main/slidetype/types/info/factoryInfo';
import type { SlideInterface, TrailEntry } from '../../main/slide/slideInterface';

function slide(txt: string, trail?: TrailEntry[]): SlideInterface {
  const s = INFO() as SlideInterface;
  s.txt = txt;
  s.immediateConclusion = true;
  if (trail !== undefined) s.trail = trail;
  return s;
}

function mountIt(s: SlideInterface, locale = 'en-US') {
  const i18n = createI18n({ legacy: false, locale, fallbackLocale: 'en-US', messages });
  return mount(InfoExercise, {
    props: { slide: s },
    global: { plugins: [i18n], stubs: { 'q-btn': true, 'q-card': { template: '<div><slot/></div>' }, 'q-card-section': { template: '<div><slot/></div>' } } },
  });
}

const FULL: TrailEntry[] = [
  { label: 'CRS', name: 'Algebra I' },
  { label: 'UNT', n: 3, name: 'Quadratics' },
  { label: 'LSN', n: 4, name: 'Graphing' },
];

describe('InfoExercise trail', () => {
  it('renders no trail for a slide without one (course title, ordinary info)', () => {
    const w = mountIt(slide('Algebra I'));
    expect(w.find('[data-cy="title-trail"]').exists()).toBe(false);
    expect(w.find('[data-cy="info-exercise"]').text()).toContain('Algebra I');
  });

  it('renders no trail when the field is missing altogether', () => {
    const s = slide('x');
    (s as unknown as { trail?: TrailEntry[] }).trail = undefined;
    expect(mountIt(s).find('[data-cy="title-trail"]').exists()).toBe(false);
  });

  it('renders course, unit and lesson lines with numbers, in order, above the heading', () => {
    const w = mountIt(slide('Module 3:<br>Roots', FULL));
    const rows = w.findAll('.sf-trail-row');
    expect(rows.map((r) => r.attributes('data-cy'))).toEqual(['trail-crs', 'trail-unt', 'trail-lsn']);
    expect(rows[0]!.find('.sf-trail-name').text()).toBe('Algebra I');
    expect(rows[1]!.find('.sf-trail-label').text()).toContain('UNT');
    expect(rows[1]!.find('.sf-trail-label').text()).toContain('3');
    expect(rows[2]!.find('.sf-trail-name').text()).toBe('Graphing');
    expect(rows[0]!.find('.sf-trail-label').text()).not.toMatch(/\d/); // the course has no number
    const html = w.html();
    expect(html.indexOf('title-trail')).toBeLessThan(html.indexOf('Module 3:'));
  });

  it('gives screen readers the full words and hides the abbreviations from them', () => {
    const w = mountIt(slide('x', FULL));
    const unit = w.get('[data-cy="trail-unt"] .sf-trail-label');
    expect(unit.get('.sf-sr-only').text()).toBe('Unit');
    expect(unit.get('[aria-hidden="true"]').text()).toBe('UNT');
    expect(w.get('[data-cy="trail-crs"] .sf-sr-only').text()).toBe('Course');
    expect(w.get('[data-cy="trail-lsn"] .sf-sr-only').text()).toBe('Lesson');
  });

  it('translates the labels (zh-CN) but never the names or the heading', () => {
    const w = mountIt(slide('Lesson 4:<br>Graphing', FULL), 'zh-CN');
    expect(w.get('[data-cy="trail-unt"] .sf-trail-label').text()).toContain('单元');
    expect(w.get('[data-cy="trail-crs"] .sf-sr-only').text()).toBe('课程');
    expect(w.get('[data-cy="trail-lsn"] .sf-trail-name').text()).toBe('Graphing');
    expect(w.text()).toContain('Lesson 4:');
  });

  it('wraps long names instead of overflowing', () => {
    const long = 'A'.repeat(300);
    const w = mountIt(slide('x', [{ label: 'CRS', name: long }]));
    expect(w.get('.sf-trail-name').text()).toBe(long);
    expect(w.get('.sf-trail-name').classes()).toContain('sf-trail-name');
  });

  it('treats a name as text, not markup', () => {
    const w = mountIt(slide('x', [{ label: 'CRS', name: '<img src=x onerror=alert(1)>' }]));
    expect(w.find('.sf-trail img').exists()).toBe(false);
    expect(w.get('.sf-trail-name').text()).toContain('<img');
  });

  it('has an entry for every locale key it uses', () => {
    for (const locale of Object.keys(messages) as (keyof typeof messages)[]) {
      const t = messages[locale].trail;
      (['CRS', 'UNT', 'LSN'] as const).forEach((k) => {
        expect(t.abbr[k], `${locale} abbr ${k}`).toBeTruthy();
        expect(t.full[k], `${locale} full ${k}`).toBeTruthy();
      });
    }
  });
});
