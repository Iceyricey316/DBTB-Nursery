import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { include: ['app/**/*.test.ts', 'tests/**/*.test.ts'], testTimeout: 30_000 },
});
