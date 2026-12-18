import js from '@eslint/js';
import globals from 'globals';

/**
 * FHCC 5.0 – Lint-Regeln.
 * Geprüft werden Repository-Skripte, Tests und die Web-Oberflächen der
 * Prototypen (Electron, Tauri). GPUI ist Rust und wird mit cargo geprüft.
 * Build-Ausgaben, Abhängigkeiten und Berichtsartefakte sind ausgenommen.
 */
export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/target/**',
      '**/build/**',
      '**/out/**',
      'reports/**',
      'research/**',
      'prototypes/gpui/**',
      'prototypes/tauri/src-tauri/target/**',
      '**/*.min.js',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs', '**/*.cjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.node,
        ...globals.browser,
        ...globals.worker,
      },
    },
    rules: {
      'no-unused-vars': ['warn', { args: 'none', varsIgnorePattern: '^_' }],
      'no-empty': ['warn', { allowEmptyCatch: true }],
      'no-control-regex': 'off',
      'no-useless-escape': 'warn',
      'no-prototype-builtins': 'off',
      'no-cond-assign': 'off',
      'no-fallthrough': 'warn',
      'no-constant-condition': ['warn', { checkLoops: false }],
      'no-inner-declarations': 'off',
      'no-undef': 'error',
      eqeqeq: ['warn', 'smart'],
    },
  },
  {
    files: ['prototypes/electron/main.cjs', 'prototypes/electron/preload.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
    rules: {
      'no-undef': 'error',
    },
  },
];
