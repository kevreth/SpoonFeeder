import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      src: fileURLToPath(new URL('./src', import.meta.url)),
      // Quasar's build resolves this. Coverage needs it too, or files that
      // import it fail to parse and drop out of the report.
      '#q-app': fileURLToPath(
        new URL('./node_modules/@quasar/app-vite/exports/wrappers.js', import.meta.url),
      ),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/ts/test/support/deterministic-setup.ts'],
    reporters: ['default'],
    coverage: {
      provider: 'v8',
      // Every source file counts, including ones no test loads (PRD-024).
      include: ['src/**/*.{ts,vue,js}'],
      exclude: ['src/ts/test/**', 'src/courses/**', 'src/**/*.d.ts'],
      // Floors: the measured result rounded down, less 2. Ratchet up.
      thresholds: { lines: 76, branches: 67 },
      reporter: ['text', 'json', 'json-summary'],
      reportsDirectory: 'reports/coverage',
    },
  },
});
