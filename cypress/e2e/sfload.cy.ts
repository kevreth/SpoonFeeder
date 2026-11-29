/**
 * E2E for PRD-002: course content loads HTML fragments with the framework-free
 * `sfLoad` helper instead of global jQuery.
 *
 * The "test" course's table slide uses `html=big.history.timeline.highlight.cosmology`,
 * which injects the timeline table and then highlights two cells.
 */
import { continueCy } from './functions';

describe('sfLoad course-content fragments', () => {
  it('injects the table fragment and runs its post-load script', () => {
    cy.visit('/');
    sessionStorage.setItem('mute', 'true');
    cy.get('[data-cy="continue"]', { timeout: 20000 }).should('be.visible');

    // course, unit, lesson, module, then mathjax / code info slides
    for (let i = 0; i < 6; i++) continueCy();

    // table (info) slide
    cy.get('#html0 table', { timeout: 10000 }).should('exist');
    cy.get('#cosmological-name').should('have.css', 'font-weight', '700');
    cy.get('#cosmological-start').should('have.css', 'font-weight', '700');

    // jQuery is no longer loaded globally
    cy.window().then((win) => {
      expect((win as unknown as { $?: unknown }).$).to.equal(undefined);
      expect((win as unknown as { jQuery?: unknown }).jQuery).to.equal(
        undefined,
      );
      expect(typeof (win as unknown as { sfLoad?: unknown }).sfLoad).to.equal(
        'function',
      );
    });
  });
});
