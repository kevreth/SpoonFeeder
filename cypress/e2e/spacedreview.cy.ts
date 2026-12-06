/**
 * E2E: spaced-review Due flow (PRD-007).
 *
 * Nothing answered today is due today, so after the course is played the
 * schedule is rewritten in storage with past due dates, then a Due review is
 * run answering one item correctly and one incorrectly.
 */
import {
  skipReviewPrompt,
  chooseOption,
  doneCy,
  continueCy,
  placeToken,
  answerLabel,
  answerNgnTypes,
} from './functions';

const KNOWN_UNCAUGHT_PATTERNS: RegExp[] = [
  /ResizeObserver loop/i,
  /Non-Error promise rejection/i,
];
Cypress.on('uncaught:exception', (err) => {
  console.log('Uncaught exception:', err.message);
  return !KNOWN_UNCAUGHT_PATTERNS.some((p) => p.test(err.message));
});

function muteAudio() {
  sessionStorage.setItem('mute', 'true');
}

function navigateToLesson1Boundary() {
  cy.visit('/');
  cy.title().should('eq', 'SpoonFeeder');
  muteAudio();

  // Info/title slides are InfoExercise (Vue) — continue via data-cy
  cy.get('[data-cy="continue"]', { timeout: 20000 }).should('be.visible');

  // Course title
  continueCy();
  // Unit 1
  continueCy();
  // Lesson 1
  continueCy();
  // Module 1
  continueCy();
  // 3 info inst slides
  continueCy();
  continueCy();
  continueCy();
  // bool yes/no/no1 — ChoiceExercise (Vue)
  chooseOption(0);
  continueCy();
  chooseOption(0);
  continueCy();
  chooseOption(0);
  continueCy();
  // ma — done then continue (Vue)
  doneCy();
  continueCy();
  // vocab slides (5 MC slides) — ChoiceExercise (Vue)
  chooseOption(0);
  continueCy();
  chooseOption(0);
  continueCy();
  chooseOption(0);
  continueCy();
  chooseOption(2);
  continueCy();
  chooseOption(3);
  continueCy();
  // sort — SortExercise (Vue)
  doneCy();
  continueCy();
  // imap — ImapExercise (Vue)
  cy.get('[data-cy="imap-region-blue"]').click();
  continueCy();

  // label — LabelExercise (Vue)
  answerLabel();
  // mc bus (click wrong) — ChoiceExercise (Vue)
  chooseOption(1);
  continueCy();
  // gap 1 — GapExercise (Vue), click-to-place
  placeToken(0, 0);
  placeToken(1, 1);
  placeToken(2, 2);
  continueCy();
  // gap 2 — GapExercise (Vue)
  placeToken(0, 0);
  placeToken(1, 1);
  placeToken(2, 2);
  continueCy();
  // select — SelectExercise (Vue)
  cy.get('[data-cy="word-4"]').click();
  cy.get('[data-cy="word-6"]').click();
  doneCy();
  continueCy();
  // mc periodic table — ChoiceExercise (Vue); answers first option
  cy.contains('learn the periodic table');
  chooseOption(0);
  continueCy();

  // NGN-format exercises appended for PRD-004 (ema, bins, cloze-text,
  // cloze-table, matrix-single, matrix-multi, bowtie, cluster)
  answerNgnTypes();
  // Continue (inside answerNgnTypes, for the cluster's last item) triggers
  // the lesson 1 boundary prompt
}


interface Entry { key: string; box: number; due: number; lastSeen: number; streak: number }

function readSchedule(): Record<string, Entry> {
  const raw = localStorage.getItem('srs_test');
  return raw ? (JSON.parse(raw).data as Record<string, Entry>) : {};
}

// Lesson 1 is complete once its boundary prompt is skipped, which unlocks its
// scope for Due reviews. The menu is hidden by the end-of-course summary, so
// the test stays mid-course (lesson 2 title slide).
function playLesson1() {
  navigateToLesson1Boundary();
  skipReviewPrompt();
  cy.get('[data-cy="continue"]', { timeout: 8000 }).should('be.visible');
}

// First main-course answers created schedule entries. Keep only the two simple
// MC items and make them due in the past (nothing answered today is due today).
function seedTwoDueItems() {
  cy.then(() => {
    const keys = Object.keys(readSchedule()).filter(
      (k) => k.includes('Choose the bus') || k.includes('periodic table'),
    );
    expect(keys).to.have.length(2);
    const seeded: Record<string, Entry> = {};
    keys.forEach((k) => {
      seeded[k] = { key: k, box: 1, streak: 1, lastSeen: 1000, due: 2000 };
    });
    localStorage.setItem('srs_test', JSON.stringify({ version: 1, data: seeded }));
  });
}

function answerDueSlide() {
  cy.get('[data-cy="review-slide"]', { timeout: 8000 }).should('be.visible');
  cy.get('[data-cy="review-slide"]').then(($slide) => {
    // bus -> correct (option 0); periodic table -> wrong (option 1)
    const pick = $slide.text().includes('periodic table') ? 1 : 0;
    cy.get(`[data-cy="review-slide"] [data-cy="option-${pick}"]`).click();
    cy.get('[data-cy="review-slide"] [data-cy="continue"]').should('be.visible').click();
  });
}

function openDueMenu() {
  cy.get('.menuBtn').click();
  cy.contains('.dropItem', 'Reviews').click();
  cy.get('[data-cy="review-due-row"]', { timeout: 8000 }).should('be.visible');
}

describe('Spaced review — Due flow', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.clearCookies();
  });

  it('schedules answers, runs a Due review, and updates due state', () => {
    playLesson1();

    seedTwoDueItems();

    openDueMenu();
    cy.get('[data-cy="review-launch-due"]').should('not.be.disabled').and('contain.text', 'Due (2)');
    cy.get('[data-cy="review-launch-due"]').click();

    cy.get('[data-cy="review-session"]', { timeout: 8000 }).should('exist');
    for (let i = 0; i < 2; i++) {
      cy.get('[data-cy="review-slide"]', { timeout: 8000 }).should('be.visible');
      cy.get('[data-cy="review-slide"]').then(($slide) => {
        // Both mc items default to the first option as the answer:
        // bus -> answer correctly (option 0); periodic table -> wrongly (option 1).
        const pick = $slide.text().includes('periodic table') ? 1 : 0;
        cy.get(`[data-cy="review-slide"] [data-cy="option-${pick}"]`).click();
        cy.get('[data-cy="review-slide"] [data-cy="continue"]').should('be.visible').click();
      });
    }
    cy.get('[data-cy="review-summary"]', { timeout: 12000 }).should('contain.text', '1 / 2');
    cy.get('[data-cy="review-done"]').click();

    // Correct answer climbed the ladder; the miss reset to box 0, both due later.
    cy.then(() => {
      const sched = readSchedule();
      const bus = Object.values(sched).find((e) => e.key.includes('Choose the bus'))!;
      const periodic = Object.values(sched).find((e) => e.key.includes('periodic table'))!;
      expect(bus.box).to.eq(2);
      expect(periodic.box).to.eq(0);
      expect(bus.due).to.be.greaterThan(Date.now());
      expect(periodic.due).to.be.greaterThan(Date.now());
      const records = JSON.parse(localStorage.getItem('reviews_test') as string).data;
      expect(records[records.length - 1]).to.include({ scopeKey: 'due', scopeType: 'due' });
    });

    // Nothing is ready now: no badge, and the Due entry is disabled with the next date.
    cy.get('[data-cy="due-badge-menu"]').should('not.exist');
    openDueMenu();
    cy.get('[data-cy="review-launch-due"]').should('be.disabled');
    cy.get('[data-cy="review-due-next"]').should('contain.text', 'Next up');
    cy.get('[data-cy="review-due-score"]').should('contain.text', '1/2');
  });
});

describe('Review state persistence (PRD-008)', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.clearCookies();
  });

  it('keeps completed scopes unlocked in a new browser session', () => {
    playLesson1();
    seedTwoDueItems();
    cy.then(() => sessionStorage.clear()); // simulate a fresh session
    cy.reload();
    cy.get('[data-cy="continue"], [data-cy="option-0"]', { timeout: 20000 }).should('exist');
    cy.get('[data-cy="due-badge-menu"]', { timeout: 8000 }).should('contain.text', '2');
    openDueMenu();
    cy.get('[data-cy="review-launch-due"]').should('not.be.disabled').and('contain.text', 'Due (2)');
  });

  it('resumes an interrupted review after a refresh', () => {
    playLesson1();
    seedTwoDueItems();
    openDueMenu();
    cy.get('[data-cy="review-launch-due"]').click();
    cy.get('[data-cy="review-session"]', { timeout: 8000 }).should('exist');
    answerDueSlide(); // first of two

    cy.reload();
    cy.get('[data-cy="review-resume"]', { timeout: 20000 }).should('be.visible');
    cy.get('[data-cy="review-resume-text"]').should('contain.text', 'unfinished review');
    cy.get('[data-cy="review-resume-confirm"]').click();

    cy.get('[data-cy="review-session"]', { timeout: 8000 }).should('exist');
    answerDueSlide(); // the remaining one only
    cy.get('[data-cy="review-summary"]', { timeout: 12000 }).should('contain.text', '/ 2');
    cy.get('[data-cy="review-done"]').click();

    cy.then(() => {
      expect(localStorage.getItem('review_draft_test')).to.eq(null);
      const records = JSON.parse(localStorage.getItem('reviews_test') as string).data;
      expect(records.filter((r: { scopeKey: string }) => r.scopeKey === 'due')).to.have.length(1);
    });
  });

  it('discarding a draft clears it', () => {
    playLesson1();
    seedTwoDueItems();
    openDueMenu();
    cy.get('[data-cy="review-launch-due"]').click();
    answerDueSlide();
    cy.reload();
    cy.get('[data-cy="review-resume-discard"]', { timeout: 20000 }).click();
    cy.get('[data-cy="review-resume"]').should('not.exist');
    cy.then(() => expect(localStorage.getItem('review_draft_test')).to.eq(null));
  });
});

export {};

describe('Mastery view (PRD-009)', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.clearCookies();
  });

  it('shows progress bars on completed scopes only and reflects the schedule', () => {
    playLesson1();

    // Two answered items: one comfortable (box 3), one learning (box 1), both due.
    cy.then(() => {
      const keys = Object.keys(readSchedule()).filter(
        (k) => k.includes('Choose the bus') || k.includes('periodic table'),
      );
      expect(keys).to.have.length(2);
      const seeded: Record<string, Entry> = {};
      keys.forEach((k) => {
        seeded[k] = {
          key: k,
          box: k.includes('bus') ? 3 : 1,
          streak: 1,
          lastSeen: 1000,
          due: 2000,
        };
      });
      localStorage.setItem('srs_test', JSON.stringify({ version: 1, data: seeded }));
    });

    openDueMenu();

    // Lesson 1 is complete: it has a bar with a summary and an accessible description.
    cy.get('[data-cy="mastery-bar-u0_l0"]', { timeout: 8000 })
      .should('have.attr', 'aria-label')
      .and('match', /0 mastered, 1 getting comfortable, 1 learning, \d+ not started yet, of \d+/);
    cy.get('[data-cy="mastery-text-u0_l0"]').invoke('text').should('match', /^0 of \d+ mastered$/);
    cy.get('[data-cy="mastery-due-u0_l0"]').invoke('text').then((t) => {
      expect(t.trim()).to.eq('2 ready for another look');
    });

    // The course is not finished, so its row stays locked with no bar.
    cy.get('[data-cy="mastery-bar-course"]').should('not.exist');
  });
});

// Issue #117: the S link on a Progress row opens that section's summary.
function savedCount(): number {
  const raw = localStorage.getItem('test');
  return raw ? (JSON.parse(raw).data as unknown[]).length : 0;
}

describe('Section summary (issue #117)', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.clearCookies();
  });

  function openProgress() {
    cy.get('.menuBtn').click();
    cy.get('.dropItem').first().click();
    cy.get('#overlayTable', { timeout: 8000 }).should('be.visible');
  }

  it('opens for the chosen row, and offers Delete only for completed sections', () => {
    playLesson1();
    openProgress();

    // Lesson 1 is finished: it names its course, unit and lesson, and can be deleted.
    cy.get('[data-cy="summary-icon-0-0"]').click();
    cy.get('[data-cy="section-summary"]').should('be.visible');
    cy.get('[data-cy="summary-crumb-crs"]').should('exist');
    cy.get('[data-cy="summary-crumb-unt"]').should('contain.text', '1');
    cy.get('[data-cy="summary-crumb-lsn"]').should('contain.text', '1');
    cy.get('[data-cy="summary-evaluation"]').should('exist');
    cy.get('[data-cy="summary-delete"]').should('not.be.disabled');
    cy.get('[data-cy="summary-restart"]').should('not.be.disabled');
    cy.get('[data-cy="section-summary"] #btn_exit').click();
    cy.get('[data-cy="section-summary"]').should('not.exist');

    // The whole course is not finished yet: no Delete, and the reason is shown.
    cy.get('[data-cy="summary-icon-course"]').click();
    cy.get('[data-cy="summary-delete"]').should('be.disabled');
    cy.get('[data-cy="summary-incomplete"]').should('be.visible');
  });

  it('Delete removes only that section after confirmation', () => {
    playLesson1();
    let before = 0;
    cy.then(() => {
      before = savedCount();
      expect(before).to.be.greaterThan(0);
    });
    openProgress();
    cy.get('[data-cy="summary-icon-0-0"]').click();
    cy.get('[data-cy="summary-delete"]').click();
    cy.get('[data-cy="summary-warning"]').should('be.visible');
    cy.get('[data-cy="summary-confirm-no"]').click();
    cy.then(() => expect(savedCount()).to.equal(before));

    cy.get('[data-cy="summary-delete"]').click();
    cy.get('[data-cy="summary-confirm-yes"]').click();
    cy.get('[data-cy="section-summary"]').should('not.exist');
    cy.then(() => expect(savedCount()).to.be.lessThan(before));
  });

  it('Restart removes the section and resumes the course at its start', () => {
    playLesson1();
    openProgress();
    cy.get('[data-cy="summary-icon-0-0"]').click();
    cy.get('[data-cy="summary-restart"]').click();
    cy.get('[data-cy="summary-confirm-yes"]').click();
    // The page reloads and the course begins again at the lesson's title slide.
    cy.get('[data-cy="title-trail"]', { timeout: 20000 }).should('exist');
    cy.get('[data-cy="info-exercise"]').should('contain.text', 'Lesson 1');
  });
});
