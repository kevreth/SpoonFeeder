/**
 * Runs the Cypress spec that writes the storage snapshot for differential replay.
 */
import { execSync } from 'child_process';
import { rmSync } from 'fs';

// cypress.config.cjs excludes this spec from ordinary runs, so clear the exclusion.
const COMMAND =
  'npx cypress run -q --spec cypress/e2e/snapshot.cy.ts --config excludeSpecPattern=[]';

export function runSnapshotSpec(
  snapshotFile: string,
  exec: (command: string) => void = (command) => {
    execSync(command, { stdio: 'inherit' });
  },
): void {
  // A snapshot from an earlier run must never stand in for this one.
  rmSync(snapshotFile, { force: true });
  exec(COMMAND);
}
