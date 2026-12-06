export function click(e1: string) {
  cy.get(e1).click();
}
export function dragDrop(e1: string, e2: string) {
  const dataTransfer = new DataTransfer();
  cy.get(e1).trigger('dragstart', { dataTransfer });
  cy.get(e2).trigger('drop', { dataTransfer });
}
export function existAndVisible(e1: string) {
  cy.get(e1).should('exist').should('be.visible');
}
export function testButton(e1: string) {
  existAndVisible(e1);
  click(e1);
}
export function elementContains(e1: string, txt: string) {
  existAndVisible(e1);
  cy.get(e1).should('contain.text', txt);
}
export function existVisibleNotEmpty(e1: string) {
  existAndVisible(e1);
  cy.get(e1).should('not.be.empty');
}
export function continueButton(ctr: number) {
  cy.get('#continueBtn')
    .should('exist')
    .should('be.visible')
    .should('not.be.empty')
    .click()
    .should(() => {
      const arr = getLocalStorageArray();
      const length = arr.length;
      expect(length).to.eq(ctr);
    });
}
export function getLocalStorageArray() {
  const data = localStorage.getItem('test') as string;
  const parsed = JSON.parse(data);
  // WebStorageAdapter wraps values in { version, data } — unwrap if present
  return parsed?.data ?? parsed;
}

// ── Vue exercise (data-cy) helpers — converted types: mc, bool, ma (PRD-001) ──
export function chooseOption(i: number) {
  cy.get(`[data-cy="option-${i}"]`).should('be.visible').click();
}
export function optionState(i: number, state: 'correct' | 'incorrect' | 'dimmed') {
  cy.get(`[data-cy="option-${i}"]`).should('have.class', `sf-option--${state}`);
}
export function doneCy() {
  cy.get('[data-cy="done"]').should('be.visible').click();
}
// GapExercise click-to-place: pick a pool token, then drop it in a gap slot.
export function placeToken(token: number, slot: number) {
  cy.get(`[data-cy="token-${token}"]`).click();
  cy.get(`[data-cy="slot-${slot}"]`).click();
}
// label 'Label the blocks by colour' — LabelExercise (Vue), click-to-place.
// RANDOM is off in e2e, so the pool is ans order (Red, Green, Blue) then Yellow.
export function answerLabel() {
  existVisibleNotEmpty('body');
  cy.get('[data-cy="label-image"]').should('be.visible');
  elementContains('[data-cy="label-remaining"]', '4');
  [0, 1, 2].forEach((i) => {
    cy.get(`[data-cy="label-token-${i}"]`).click();
    cy.get(`[data-cy="label-slot-${i + 1}"]`).click();
  });
  cy.get('[data-cy="label-slot-1"]').should('have.class', 'sf-label-slot--correct');
  cy.get('[data-cy="label-slot-2"]').should('have.class', 'sf-label-slot--correct');
  cy.get('[data-cy="label-slot-3"]').should('have.class', 'sf-label-slot--correct');
  cy.contains('Number correct: 3');
  continueCy();
}
export function continueCy() {
  cy.get('[data-cy="continue"]').should('be.visible').click();
}
export function continueCyCount(ctr: number) {
  cy.get('[data-cy="continue"]')
    .should('be.visible')
    .click()
    .should(() => {
      expect(getLocalStorageArray().length).to.eq(ctr);
    });
}
export function runFullJourney() {
  cy.visit('/');
  cy.title().should('eq', 'SpoonFeeder');
  sessionStorage.setItem('mute', 'true');

  // Info/title slides are InfoExercise (Vue) — continue via data-cy
  cy.get('[data-cy="continue"]', { timeout: 20000 }).should('be.visible');

  existVisibleNotEmpty('body');
  elementContains('body', 'course 1');
  cy.get('[data-cy="title-trail"]').should('not.exist'); // course title: no trail
  continueCy();

  // Title-slide trail (PRD-012): each division lists the ones enclosing it.
  existVisibleNotEmpty('body');
  elementContains('body', 'unit 1');
  cy.get('[data-cy="trail-crs"]').should('contain.text', 'course 1');
  cy.get('[data-cy="trail-unt"]').should('not.exist');
  continueCy();

  existVisibleNotEmpty('body');
  elementContains('body', 'lesson 1');
  cy.get('[data-cy="trail-crs"]').should('contain.text', 'course 1');
  cy.get('[data-cy="trail-unt"]').should('contain.text', 'unit 1').and('contain.text', '1');
  cy.get('[data-cy="trail-lsn"]').should('not.exist');
  continueCy();

  existVisibleNotEmpty('body');
  elementContains('body', 'module 1');
  cy.get('[data-cy="trail-crs"]').should('contain.text', 'course 1');
  cy.get('[data-cy="trail-unt"]').should('contain.text', 'unit 1');
  cy.get('[data-cy="trail-lsn"]').should('contain.text', 'lesson 1');
  cy.get('[data-cy="trail-crs"] .sf-sr-only').should('have.text', 'Course');
  continueCy();

  continueCy(); //Mathjax (info)
  continueCy(); //code (info)
  continueCy(); //table (info)

  // bool 'yes' (ans yes) — ChoiceExercise (Vue)
  existVisibleNotEmpty('body');
  elementContains('body', 'yes');
  chooseOption(0);
  optionState(0, 'correct');
  continueCy();

  // bool 'no' (ans no) — option 0 is 'yes' → incorrect
  existVisibleNotEmpty('body');
  elementContains('body', 'no');
  chooseOption(0);
  optionState(0, 'incorrect');
  continueCy();

  // bool 'no1' (ans no) — option 0 is 'yes' → incorrect
  existVisibleNotEmpty('body');
  elementContains('body', 'no1');
  chooseOption(0);
  optionState(0, 'incorrect');
  continueCy();

  // ma 'Choose A and C' — submit with nothing selected (Vue Done button)
  existVisibleNotEmpty('body');
  doneCy();
  continueCy();

  // vocab → 5 mc children (ChoiceExercise)
  chooseOption(0);
  existVisibleNotEmpty('body');
  continueCy();
  chooseOption(0);
  optionState(0, 'incorrect');
  continueCy();
  chooseOption(2);
  continueCy();
  chooseOption(3);
  continueCy();
  chooseOption(0);
  continueCyCount(16);

  // sort 'sort' — SortExercise (Vue); submit current order
  existVisibleNotEmpty('body');
  doneCy();
  continueCy();

  // imap 'choose blue' — ImapExercise (Vue); region ids come from imap.map.svg
  existVisibleNotEmpty('body');
  cy.get('[data-cy="imap-image"]').should('be.visible');
  cy.get('[data-cy="imap-overlay"] [role="button"]').should('have.length', 2);
  cy.get('[data-cy="imap-region-blue"]').click();
  continueCy();

  answerLabel();

  // mc 'Choose the bus' — ChoiceExercise (Vue); click car (option 1)
  existVisibleNotEmpty('body');
  cy.contains('bus');
  chooseOption(1);
  continueCy();

  // gap 1 (all correct) — GapExercise (Vue), click-to-place
  existVisibleNotEmpty('body');
  existAndVisible('[data-cy="token-0"]');
  existAndVisible('[data-cy="token-1"]');
  existAndVisible('[data-cy="token-2"]');
  existAndVisible('[data-cy="slot-0"]');
  existAndVisible('[data-cy="slot-1"]');
  existAndVisible('[data-cy="slot-2"]');
  elementContains('[data-cy="remaining"]', '3');
  placeToken(0, 0);
  elementContains('[data-cy="remaining"]', '2');
  placeToken(1, 1);
  elementContains('[data-cy="remaining"]', '1');
  placeToken(2, 2);
  elementContains('[data-cy="remaining"]', '0');
  cy.get('[data-cy="slot-0"]').should('have.class', 'sf-gap-slot--correct');
  cy.get('[data-cy="slot-1"]').should('have.class', 'sf-gap-slot--correct');
  cy.get('[data-cy="slot-2"]').should('have.class', 'sf-gap-slot--correct');
  cy.contains('Number correct: 3');
  cy.contains('Number questions: 3');
  cy.contains('100%');
  continueCy();

  // gap 2 (some wrong) — token-2→slot-1, token-1→slot-2 are misplaced
  existVisibleNotEmpty('body');
  elementContains('[data-cy="remaining"]', '3');
  placeToken(0, 0);
  placeToken(2, 1);
  placeToken(1, 2);
  elementContains('[data-cy="remaining"]', '0');
  cy.get('[data-cy="slot-0"]').should('have.class', 'sf-gap-slot--correct');
  cy.get('[data-cy="slot-1"]').should('have.class', 'sf-gap-slot--incorrect');
  cy.get('[data-cy="slot-2"]').should('have.class', 'sf-gap-slot--incorrect');
  cy.contains('Number correct: 1');
  cy.contains('Number questions: 3');
  cy.contains('33%');
  continueCy();

  // select — SelectExercise (Vue); ans=[5,6], choose 4 and 6
  existVisibleNotEmpty('body');
  cy.get('[data-cy="word-4"]').click();
  cy.get('[data-cy="word-6"]').click();
  doneCy();
  cy.get('[data-cy="word-4"]').should('have.class', 'sf-word--incorrect');
  cy.get('[data-cy="word-5"]').should('have.class', 'sf-word--missed');
  cy.get('[data-cy="word-6"]').should('have.class', 'sf-word--correct');
  continueCy();

  // mc 'periodic table' — ChoiceExercise (Vue)
  existVisibleNotEmpty('body');
  cy.contains('learn the periodic table');
  chooseOption(0);
  continueCy();

  answerNgnTypes();

  // Lesson 1 boundary prompt — skip
  skipReviewPrompt();

  // Lesson 2 navigation (info, Vue)
  existVisibleNotEmpty('body');
  elementContains('body', 'lesson 2');
  continueCy();

  existVisibleNotEmpty('body');
  elementContains('body', 'module 2');
  continueCy();

  // mc Mercury — ChoiceExercise (Vue)
  existVisibleNotEmpty('body');
  cy.contains('closest to the Sun');
  chooseOption(0); // Mercury — correct
  continueCy();

  // mc water — ChoiceExercise (Vue)
  existVisibleNotEmpty('body');
  cy.contains('chemical symbol for water');
  chooseOption(0); // H2O — correct
  continueCy();

  // Lesson 2 + unit + course boundary prompts — skip all
  skipReviewPrompt();
  skipReviewPrompt();
  skipReviewPrompt();

  existVisibleNotEmpty('body');
  cy.contains('a,b,c,d');
  cy.contains('blue');
  cy.contains('ans');
  cy.contains('Mercury');
  cy.contains('H2O');
  cy.contains('.stat-value', '42');
  cy.contains('.stat-value', '36');
  cy.contains('.stat-value', '86%');
  cy.get('[data-cy="start-over"]').should('be.visible').click();

  // After restart, the first slide is the course title (info, Vue)
  cy.get('[data-cy="continue"]', { timeout: 10000 }).should('be.visible');
  cy.contains('course 1');
}

// Answers the 8 NGN-format exercises appended after the periodic-table mc
// (ema, bins, cloze-text, cloze-table, matrix-single, matrix-multi, bowtie,
// and a 2-item cluster) — every response is correct, contributing 9 saved
// entries (7 single-answer types + 2 cluster children) and 20 responses/20
// correct to the final course-summary stats (PRD-004).
export function answerNgnTypes() {
  // ema — extended multiple response (ChoiceExercise, multiple=true)
  existVisibleNotEmpty('body');
  chooseOption(0);
  chooseOption(1);
  doneCy();
  optionState(0, 'correct');
  optionState(1, 'correct');
  continueCy();

  // bins — extended drag-and-drop (click pool token, then destination bin)
  existVisibleNotEmpty('body');
  cy.get('[data-cy="token-0"]').click();
  cy.get('[data-cy="bin-0"]').click();
  cy.get('[data-cy="token-1"]').click();
  cy.get('[data-cy="bin-1"]').click();
  cy.get('[data-cy="token-2"]').click();
  cy.get('[data-cy="bin-0"]').click();
  cy.get('[data-cy="token-3"]').click();
  cy.get('[data-cy="bin-1"]').click();
  continueCy();

  // cloze-text — dropdown inline in prose
  existVisibleNotEmpty('body');
  cy.get('[data-cy="dropdown-0"]').click();
  cy.get('[data-cy="dropdown-0-option-0"]').click();
  cy.get('[data-cy="dropdown-1"]').click();
  cy.get('[data-cy="dropdown-1-option-0"]').click();
  continueCy();

  // cloze-table — dropdown per table row
  existVisibleNotEmpty('body');
  cy.get('[data-cy="dropdown-0"]').click();
  cy.get('[data-cy="dropdown-0-option-0"]').click();
  cy.get('[data-cy="dropdown-1"]').click();
  cy.get('[data-cy="dropdown-1-option-1"]').click();
  continueCy();

  // matrix-single — one radio cell per row
  existVisibleNotEmpty('body');
  cy.get('[data-cy="cell-0-0"]').click();
  cy.get('[data-cy="cell-1-1"]').click();
  continueCy();

  // matrix-multi — checkbox cells, submitted via Done
  existVisibleNotEmpty('body');
  cy.get('[data-cy="cell-0-0"]').click();
  cy.get('[data-cy="cell-1-1"]').click();
  doneCy();
  continueCy();

  // bowtie — condition + 2 actions + 2 monitors, single screen
  existVisibleNotEmpty('body');
  cy.get('[data-cy="condition-0"]').click();
  cy.get('[data-cy="action-0"]').click();
  cy.get('[data-cy="action-1"]').click();
  cy.get('[data-cy="monitor-0"]').click();
  cy.get('[data-cy="monitor-1"]').click();
  continueCy();

  // cluster — 2 linked items sharing a GroupContextBanner
  existVisibleNotEmpty('body');
  elementContains('[data-cy="group-progress"]', 'Item 1 of 2');
  elementContains('[data-cy="group-tag"]', 'Analyze Cues');
  chooseOption(0);
  continueCy();

  existVisibleNotEmpty('body');
  elementContains('[data-cy="group-progress"]', 'Item 2 of 2');
  elementContains('[data-cy="group-tag"]', 'Take Actions');
  chooseOption(0);
  chooseOption(1);
  doneCy();
  continueCyCount(33);
}

export function skipReviewPrompt() {
  cy.get('[data-cy="review-prompt"]', { timeout: 8000 }).should('be.visible');
  cy.get('[data-cy="review-skip"]').click();
  // No not.exist check — when multiple boundaries fire, the next prompt
  // appears immediately after Vue flushes, so the element is never absent.
}

export function printWebStorage() {
  Cypress.Commands.add('printWebStorage' as any, () => {
    cy.window().then((win: Window) => {
      const storageTypes: Record<string, Storage> = {
        local: win.localStorage,
        session: win.sessionStorage,
      };

      Object.keys(storageTypes).forEach((type: string) => {
        const storage = storageTypes[type];
        console.log(`${type} storage:`);
        for (let i = 0; i < storage.length; i++) {
          const key = storage.key(i) as string;
          const value = storage.getItem(key);
          console.log(`  ${key}: ${value}`);
        }
      });
    });
  });
}
