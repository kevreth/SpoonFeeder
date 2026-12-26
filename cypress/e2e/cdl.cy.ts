// The composed CDL course in the browser (PRD-025): every question accepts its
// answer, and the drawings shared between states load.
import { load } from 'js-yaml';
import { answerExercise, type Slide } from './answers';
import { continueCy, skipReviewPrompt } from './functions';

Cypress.on('uncaught:exception', (err) => !/ResizeObserver loop|Non-Error promise rejection/i.test(err.message));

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
      const explained = new Set<string>();
      slides.forEach((slide) => {
        if (slide === 'review') return skipReviewPrompt();
        if (slide && slide.type !== 'info') {
          answerExercise(slide);
          // The explanation opens for each kind of exercise.
          if (!explained.has(slide.type)) {
            explained.add(slide.type);
            cy.get('#explainIcon').click();
            cy.get('.exp-box').should('contain.text', (slide.exp as string).trim());
            cy.get('#btn_exit').click();
            cy.get('.exp-box').should('not.exist');
          }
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
      cy.wrap(null).then(() => {
        expect(drawings).to.eq((text.match(/image::/g) ?? []).length);
        expect([...explained].sort()).to.deep.eq(['bool', 'gap', 'mc', 'sort']);
      });
    });
  });
});
