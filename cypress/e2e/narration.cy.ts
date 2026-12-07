// Narration e2e with a fake speech engine (PRD-018 T-460). Nothing is spoken for
// real: the fake records utterances and ends them at once.
interface FakeWindow extends Window {
  __spoken: string[];
}

function visit(audioOn: boolean) {
  cy.visit('/', {
    onBeforeLoad(win) {
      const w = win as FakeWindow;
      w.__spoken = [];
      win.localStorage.setItem(
        'narrationSettings',
        JSON.stringify({ audioOn, readAlong: 'OFF', voice: '', speed: 1, access: 'STANDARD' }),
      );
      Object.defineProperty(win, 'speechSynthesis', {
        configurable: true,
        value: {
          speak(u: { text: string; onend?: () => void }) {
            w.__spoken.push(u.text);
            setTimeout(() => u.onend?.(), 0);
          },
          cancel() {},
          pause() {},
          resume() {},
          getVoices: () => [],
        },
      });
    },
  });
}

Cypress.on('uncaught:exception', (err) => !/ResizeObserver loop|Non-Error promise rejection/i.test(err.message));

describe('narration', () => {
  it('speaks the first slide when audio is on and Continue stays one click', () => {
    visit(true);
    cy.get('[data-cy="continue"]').should('be.visible');
    cy.window().should((win) => {
      expect((win as FakeWindow).__spoken.length).to.be.greaterThan(0);
    });
    cy.get('[data-cy="narration-stop"]').should('exist');
    cy.get('[data-cy="continue"]').click();
    cy.get('[data-cy="narration"]').should('exist');
  });

  it('speaks nothing and shows no playback buttons when audio is off', () => {
    visit(false);
    cy.get('[data-cy="continue"]').should('be.visible');
    cy.window().then((win) => {
      expect((win as FakeWindow).__spoken).to.have.length(0);
    });
    cy.get('[data-cy="narration-stop"]').should('not.exist');
    cy.get('[data-cy="narration-settings"]').should('exist');
  });
});
