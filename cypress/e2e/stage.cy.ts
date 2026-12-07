// The history course with info stages (PRD-013): the scene appears, persists
// across slides, Continue stays one click, and small screens show only the text.
function visitHistory() {
  cy.visit('/', {
    onBeforeLoad(win) {
      win.localStorage.setItem('userChoseCourse', 'true');
      win.localStorage.setItem('courseName', JSON.stringify('history'));
      win.sessionStorage.setItem('mute', JSON.stringify('true'));
    },
  });
  cy.get('[data-cy="continue"]', { timeout: 20000 }).should('be.visible');
}

/** Continue past the course, unit, lesson and module title slides. */
function toFirstStageSlide() {
  cy.contains('Big History').should('be.visible');
  for (const heading of ['Unit 1', 'Lesson 1', 'Module 1']) {
    cy.get('[data-cy="continue"]').click();
    cy.contains(heading).should('be.visible');
  }
  cy.get('[data-cy="continue"]').click();
  cy.contains('from the beginning of the universe').should('be.visible');
}

Cypress.on('uncaught:exception', (err) => !/ResizeObserver loop|Non-Error promise rejection/i.test(err.message));

describe('info stage', () => {
  it('shows one persistent scene across consecutive slides', () => {
    cy.viewport(1280, 800);
    visitHistory();
    toFirstStageSlide();
    cy.get('[data-cy="stage"]').should('be.visible').and('have.attr', 'data-stage', 'timeline/intro');
    cy.get('[data-cy="continue"]').should(($b) => {
      expect($b[0]!.getBoundingClientRect().bottom).to.be.lessThan(800);
    });
    cy.get('[data-cy="stage"]').then(($c) => $c.attr('data-mark', 'same'));
    cy.wait(6000);
    cy.screenshot('stage-intro', { capture: 'viewport' });
    cy.get('[data-cy="continue"]').click();
    cy.get('[data-cy="stage"]').should('have.attr', 'data-stage', 'timeline/nature').and('have.attr', 'data-mark', 'same');
    cy.wait(6000);
    cy.screenshot('stage-nature', { capture: 'viewport' });
  });

  it('shows only the text card on a phone in portrait, with Continue on screen', () => {
    cy.viewport(360, 640);
    visitHistory();
    toFirstStageSlide();
    cy.get('[data-cy="stage"]').should('not.be.visible');
    cy.get('[data-cy="continue"]').should('be.visible');
    cy.screenshot('stage-phone', { capture: 'viewport' });
  });
});
