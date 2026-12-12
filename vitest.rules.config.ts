import { defineConfig } from 'vitest/config';

/** The Firestore rules tests: `npm run test:rules` (starts the emulator around them). */
export default defineConfig({
  test: {
    include: ['rules/**/*.test.ts'],
    environment: 'node',
    globals: true,
    testTimeout: 20000,
    fileParallelism: false,
  },
});
