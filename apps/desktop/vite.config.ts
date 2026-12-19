import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Tauri 2 erwartet einen festen Port im Entwicklungsmodus.
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  resolve: {
    alias: {
      '@fhcc5/shared': r('../../packages/shared/src/index.ts'),
      '@fhcc5/contracts': r('../../packages/contracts/src/index.ts'),
      '@fhcc5/configuration': r('../../packages/configuration/src/index.ts'),
      '@fhcc5/design-tokens/tokens.css': r('../../packages/design-tokens/styles/tokens.css'),
      '@fhcc5/design-tokens': r('../../packages/design-tokens/src/index.ts'),
      '@fhcc5/diagnostics': r('../../packages/diagnostics/src/index.ts'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 1420,
    strictPort: true,
    watch: { ignored: ['**/src-tauri/**'] },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: false,
  },
});
