import { vi } from 'vitest';
import type { MockInstance } from 'vitest';

/**
 * Silence `console.error` for the current test and return the spy so the test
 * can assert on it. Call from tests that feed deliberately corrupt data to code
 * that logs the corruption (the storage adapters), so that expected log lines
 * do not bury real failures in `make` output. Restore with `vi.restoreAllMocks()`
 * in an `afterEach`.
 */
export function muteConsoleError(): MockInstance {
  return vi.spyOn(console, 'error').mockImplementation(() => {});
}
