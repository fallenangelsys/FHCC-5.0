import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: '@fhcc5/configuration/node', replacement: r('./packages/configuration/src/node.ts') },
      { find: '@fhcc5/diagnostics/logger', replacement: r('./packages/diagnostics/src/logger.ts') },
      { find: '@fhcc5/shared', replacement: r('./packages/shared/src/index.ts') },
      { find: '@fhcc5/contracts', replacement: r('./packages/contracts/src/index.ts') },
      { find: '@fhcc5/configuration', replacement: r('./packages/configuration/src/index.ts') },
      { find: '@fhcc5/diagnostics', replacement: r('./packages/diagnostics/src/index.ts') },
    ],
  },
  test: {
    environment: 'node',
    include: [
      'packages/*/test/**/*.test.ts',
      'apps/engine/test/**/*.test.ts',
      'apps/desktop/src/**/*.test.ts',
      'apps/desktop/src/**/*.test.tsx',
    ],
    clearMocks: true,
    restoreMocks: true,
    testTimeout: 20000,
    hookTimeout: 20000,
  },
});
