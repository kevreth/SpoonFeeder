import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runSnapshotSpec } from '../../../../scripts/replayRun';

describe('runSnapshotSpec', () => {
  let dir: string;
  let snapshot: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'replay-'));
    snapshot = join(dir, 'current-snapshot.json');
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('runs the snapshot spec, which the config excludes by default', () => {
    const commands: string[] = [];
    runSnapshotSpec(snapshot, (command) => commands.push(command));

    expect(commands).toHaveLength(1);
    expect(commands[0]).toContain('--spec cypress/e2e/snapshot.cy.ts');
    expect(commands[0]).toContain('excludeSpecPattern=[]');
  });

  it('removes a snapshot left by an earlier run before running', () => {
    writeFileSync(snapshot, '{}');
    let presentDuringRun = true;
    runSnapshotSpec(snapshot, () => {
      presentDuringRun = existsSync(snapshot);
    });

    expect(presentDuringRun).toBe(false);
  });
});
