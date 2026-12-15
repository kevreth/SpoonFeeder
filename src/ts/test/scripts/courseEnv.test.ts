// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import quasarConfig from '../../../../quasar.config.js';

// COURSE picks the course a dev server or build starts with. app-vite drops
// build options it does not know without an error, so the name matters.
async function defaultCourse(): Promise<unknown> {
  const configure = quasarConfig as unknown as (ctx: object) => unknown;
  const config = (await configure({ mode: {}, modeName: 'spa' })) as {
    build: { defineEnv?: Record<string, unknown> };
  };
  return config.build.defineEnv?.DEFAULT_COURSE;
}

describe('COURSE environment variable', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('becomes the default course', async () => {
    vi.stubEnv('COURSE', 'cdl.wa');
    expect(await defaultCourse()).toBe('cdl.wa');
  });

  it('falls back to the test course', async () => {
    vi.stubEnv('COURSE', '');
    expect(await defaultCourse()).toBe('test');
  });
});
