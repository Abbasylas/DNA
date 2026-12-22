import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{apps,packages}/*/test/**/*.test.ts'],
    // Some tests simulate many worlds.
    testTimeout: 60_000,
  },
});
