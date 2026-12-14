// Reloading mid-course keeps the learner's place and answers (PRD-024).
import { chooseOption, continueCy, doneCy, optionState } from './functions';

Cypress.on('uncaught:exception', (err) => !/ResizeObserver loop|Non-Error promise rejection/i.test(err.message));

const ready = () => cy.get('[data-cy="continue"]', { timeout: 20000 }).should('exist');
const unanswered = () => cy.get('[data-cy="continue"]').should('not.be.visible');
const answered = () => cy.get('[data-cy="continue"]').should('be.visible');

describe('resume after reload', () => {
  it('restores an answered slide, and moves on once continued', () => {
    cy.visit('/', { onBeforeLoad: (win) => win.sessionStorage.setItem('mute', 'true') });
    ready();
    // course, unit, lesson and module titles, then three info slides
    for (let i = 0; i < 7; i++) continueCy();

    // bool 'yes', answered correctly
    chooseOption(0);
    optionState(0, 'correct');
    cy.reload();
    ready();
    cy.get('[data-cy="choice-exercise"]').should('contain.text', 'yes');
    optionState(0, 'correct');
    answered();

    // Continue, then reload: the next slide, unanswered
    continueCy();
    unanswered();
    cy.reload();
    ready();
    cy.get('[data-cy="choice-exercise"] .sf-question').should('contain.text', 'no');
    unanswered();

    // bool 'no', answered wrongly
    chooseOption(0);
    optionState(0, 'incorrect');
    cy.reload();
    ready();
    optionState(0, 'incorrect');
    optionState(1, 'correct');
    continueCy();

    // bool 'no1'
    chooseOption(1);
    continueCy();

    // ma, submitted with nothing selected: still answered after a reload
    cy.get('[data-cy="choice-exercise"]').should('contain.text', 'Choose A and C');
    doneCy();
    answered();
    cy.reload();
    ready();
    cy.get('[data-cy="choice-exercise"]').should('contain.text', 'Choose A and C');
    answered();
  });
});
