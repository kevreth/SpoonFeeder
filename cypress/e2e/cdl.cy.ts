// The composed CDL course in the browser (PRD-025): every question accepts its
// answer, and the drawings shared between states load.
import { load } from 'js-yaml';
import { chooseOption, continueCy, skipReviewPrompt } from './functions';

Cypress.on('uncaught:exception', (err) => !/ResizeObserver loop|Non-Error promise rejection/i.test(err.message));

type Slide = { type: string; txt: string; o?: string[]; ans?: string };
type Division = { name: string; inst?: Slide[]; exercises?: Slide[]; lessons?: Division[]; modules?: Division[] };

const hasExercises = (lesson: Division) => !!lesson.modules?.some((m) => m.exercises?.length);

/** What the app shows, in order; null is a title slide, 'review' the prompt after a lesson or unit. */
const slidesOf = (course: { units: Division[] }) => {
  const out: (Slide | 'review' | null)[] = [null];
  for (const unit of course.units) {
    out.push(null);
    for (const lesson of unit.lessons ?? []) {
      out.push(null);
      for (const module of lesson.modules ?? []) out.push(null, ...(module.inst ?? []), ...(module.exercises ?? []));
      if (hasExercises(lesson)) out.push('review');
    }
    if (unit.lessons?.some(hasExercises)) out.push('review');
  }
  return out;
};

const answerOf = (slide: Slide) => (slide.type === 'mc' ? (slide.o as string[])[0] : String(slide.ans));

describe('CDL: Washington', () => {
  it('can be completed, with its shared drawings', () => {
    cy.visit('/', {
      onBeforeLoad: (win) => {
        win.localStorage.setItem('userChoseCourse', 'true');
        win.localStorage.setItem('courseName', JSON.stringify('cdl.wa'));
        win.sessionStorage.setItem('mute', 'true');
      },
    });
    cy.get('[data-cy="continue"]', { timeout: 20000 }).should('exist');

    cy.readFile('src/courses/cdl.wa/course.yml').then((text: string) => {
      const slides = slidesOf(load(text) as { units: Division[] });
      let drawings = 0;
      slides.forEach((slide) => {
        if (slide === 'review') return skipReviewPrompt();
        if (slide && slide.type !== 'info') {
          cy.get('[data-cy="choice-exercise"]').should('be.visible');
          const answer = answerOf(slide);
          cy.get('[data-cy^="option-"]').then(($options) => {
            const index = [...$options].findIndex((o) => o.innerText.trim() === answer);
            expect(index, `option "${answer}" for "${slide.txt}"`).to.be.at.least(0);
            chooseOption(index);
            cy.get(`[data-cy="option-${index}"]`).should('have.class', 'sf-option--correct');
          });
        } else if (slide?.txt.includes('image::')) {
          drawings++;
          cy.get('[data-cy="info-exercise"] img')
            .should('be.visible')
            .and(($img) => {
              const img = $img[0] as HTMLImageElement;
              expect(img.naturalWidth).to.be.greaterThan(0);
              const room = (img.closest('[data-cy="info-exercise"]') as HTMLElement).clientWidth;
              expect(img.getBoundingClientRect().width, 'drawing fits the card').to.be.at.most(room);
            });
          cy.screenshot(`cdl-drawing-${drawings}`, { capture: 'viewport', overwrite: true });
        }
        continueCy();
      });
      cy.wrap(null).then(() => expect(drawings).to.eq(2));
    });
  });
});
