// The voice pack manifest is fetched only when narration is on (PRD-023).
Cypress.on('uncaught:exception', (err) => !/ResizeObserver loop|Non-Error promise rejection/i.test(err.message));

function visit(audioOn: boolean) {
  let requests = 0;
  cy.intercept('GET', '**/voice-packs/**/manifest.json', (req) => {
    requests++;
    req.reply({ clips: {} });
  }).as('manifest');
  cy.visit('/', {
    onBeforeLoad(win) {
      win.localStorage.setItem(
        'narrationSettings',
        JSON.stringify({ audioOn, readAlong: 'OFF', voice: '', speed: 1, access: 'STANDARD' }),
      );
    },
  });
  cy.get('[data-cy="continue"]').should('be.visible');
  return () => requests;
}

describe('voice pack', () => {
  it('fetches the manifest with audio on', () => {
    visit(true);
    cy.wait('@manifest');
  });

  it('fetches nothing with audio off', () => {
    const requests = visit(false);
    cy.wait(500).then(() => expect(requests()).to.equal(0));
  });
});
