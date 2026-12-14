// Studying units in any order (PRD-026), on the Washington CDL course.
import { load } from 'js-yaml';
import { chooseOption, continueCy, skipReviewPrompt } from './functions';

Cypress.on('uncaught:exception', (err) => !/ResizeObserver loop|Non-Error promise rejection/i.test(err.message));

type Slide = { type: string; txt: string };
type Division = { name: string; inst?: Slide[]; exercises?: Slide[]; lessons?: Division[]; modules?: Division[] };

/** What a unit shows in order; 'review' is a prompt on finishing a lesson or the unit. */
const stepsOf = (unit: Division) => {
  const out: (Slide | 'title' | 'review')[] = ['title'];
  const asks = (l: Division) => !!l.modules?.some((m) => m.exercises?.length);
  for (const lesson of unit.lessons ?? []) {
    out.push('title');
    for (const m of lesson.modules ?? []) out.push('title', ...(m.inst ?? []), ...(m.exercises ?? []));
    if (asks(lesson)) out.push('review');
  }
  if (unit.lessons?.some(asks)) out.push('review');
  return out;
};

const walk = (unit: Division) =>
  stepsOf(unit).forEach((step) => {
    if (step === 'review') return skipReviewPrompt();
    if (step !== 'title' && step.type !== 'info') {
      cy.get('[data-cy="choice-exercise"]').should('be.visible');
      chooseOption(0);
    }
    continueCy();
  });

const shows = (text: string) => cy.get('[data-cy="info-exercise"]', { timeout: 20000 }).should('contain.text', text);
const ready = () => cy.get('[data-cy="continue"]', { timeout: 20000 }).should('be.visible');
const openUnits = () => {
  cy.get('.menuBtn').click();
  cy.get('[data-cy="menu-units"]').click();
  cy.get('[data-cy="unit-list"]').should('be.visible');
};
const pick = (unit: number) => cy.get(`[data-cy="unit-${unit}"]`).click();
/** Saves the storage a build would find, for the older-build check. */
const keep = (name: string) =>
  cy.wait(500).window().then((win) => {
    const local = Object.fromEntries(Object.keys(win.localStorage).map((k) => [k, win.localStorage.getItem(k)]));
    cy.writeFile(`cypress/replay/units-${name}.json`, local);
  });

describe('choosing units', () => {
  it('keeps every answer and the place while units are studied out of order', () => {
    cy.visit('/', {
      onBeforeLoad: (win) => {
        win.sessionStorage.setItem('mute', 'true');
        if (win.localStorage.getItem('courseName')) return;
        win.localStorage.setItem('userChoseCourse', 'true');
        win.localStorage.setItem('courseName', JSON.stringify('cdl.wa'));
      },
    });
    ready();

    cy.readFile('src/courses/cdl.wa/course.yml').then((text: string) => {
      const units = (load(text) as { units: Division[] }).units;
      const last = units.length - 1;

      // Jump to the last unit: its title, and the usual trail inside it.
      openUnits();
      pick(last);
      shows(units[last]!.name);
      cy.get('[data-cy="trail-crs"]').should('exist');
      keep('jumped');

      // Finishing it leaves only earlier units: the list opens, not the end screen.
      walk(units[last]!);
      cy.get('[data-cy="choose-unit"]').should('be.visible');
      cy.get('[data-cy="end-screen"]').should('not.exist');
      cy.get(`[data-cy="unit-${last}"]`).should('contain.text', 'Finished');
      keep('last-unit-done');
      cy.reload();
      cy.get('[data-cy="choose-unit"]', { timeout: 20000 }).should('be.visible');

      // Jumping ahead unlocked nothing behind it.
      cy.get('.menuBtn').click();
      cy.contains('.dropItem', 'Reviews').click();
      cy.get(`[data-cy="review-launch-focused-u${last}_l0"]`).should('exist');
      cy.get('[data-cy="review-launch-focused-u1_l0"]').should('not.exist');
      cy.get('.review-scope-locked').should('have.length.greaterThan', 0);
      cy.reload();

      // Two units part-way, switching between them and reloading.
      cy.get('[data-cy="choose-unit"]', { timeout: 20000 }).should('be.visible');
      pick(0);
      shows(units[0]!.name);
      continueCy();
      shows(units[0]!.lessons![0]!.name);
      cy.wait(500);
      cy.reload();
      shows(units[0]!.lessons![0]!.name);

      openUnits();
      pick(1);
      shows(units[1]!.name);
      continueCy();
      openUnits();
      pick(0);
      shows(units[0]!.lessons![0]!.name);
      cy.get(`[data-cy="nav-crs"]`).should('exist');

      // A finished unit asks before anything is removed.
      openUnits();
      pick(last);
      cy.get('[data-cy="unit-confirm"]').should('be.visible');
      cy.get('[data-cy="unit-cancel"]').click();
      cy.get(`[data-cy="unit-${last}"]`).should('contain.text', 'Finished');
      pick(last);
      cy.get('[data-cy="unit-restart"]').click();
      shows(units[last]!.name);
      // The part-finished unit is still where it was.
      openUnits();
      pick(1);
      shows(units[1]!.lessons![0]!.name);
      keep('two-units-open');
    });
  });
});
