// Answers a slide of a CDL course correctly, by its type.
import { chooseOption, doneCy, placeToken } from './functions';

export type Slide = { type: string; txt: string; o?: string[]; ans?: string | string[]; exp?: string };

export function answerExercise(slide: Slide) {
  // Ordering slides are written in answer order, which is shown while RANDOM is off.
  if (slide.type === 'sort') return doneCy();
  if (slide.type === 'gap') {
    cy.get('[data-cy="remaining"]').should('be.visible');
    (slide.ans as string[]).forEach((_, i) => placeToken(i, i));
    cy.get('[data-cy="gap-summary"]').should('contain.text', '100%');
    return;
  }
  const answer = slide.type === 'mc' ? (slide.o as string[])[0] : String(slide.ans);
  cy.get('[data-cy="choice-exercise"]').should('be.visible');
  cy.get('[data-cy^="option-"]').then(($options) => {
    const index = [...$options].findIndex((o) => o.innerText.trim().replace(/\u2019/g, "'") === answer);
    expect(index, `option "${answer}" for "${slide.txt}"`).to.be.at.least(0);
    chooseOption(index);
    cy.get(`[data-cy="option-${index}"]`).should('have.class', 'sf-option--correct');
  });
}
