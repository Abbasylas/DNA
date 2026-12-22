import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

// The engine must give identical results in every JavaScript engine and version.
// JavaScript only guarantees exact results for these Math members. The rest, such as
// Math.sin and Math.pow, may differ between versions and would break exact replay.
const EXACT_MATH = ['abs', 'ceil', 'floor', 'imul', 'max', 'min', 'round', 'sign', 'sqrt', 'trunc'];
const exactMathPattern = `/^(${EXACT_MATH.join('|')})$/`;

export default defineConfig(
  { ignores: ['**/dist/**', '**/.next/**', '**/coverage/**', '**/next-env.d.ts'] },
  js.configs.recommended,
  tseslint.configs.strict,
  { files: ['apps/web/**/*.{ts,tsx}'], extends: [reactHooks.configs.flat.recommended] },
  {
    files: ['packages/engine/src/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...['Date', 'performance', 'crypto', 'process', 'globalThis', 'setTimeout', 'setInterval'].map(
          (name) => ({ name, message: 'The engine must not depend on time, randomness or its host.' }),
        ),
      ],
      'no-restricted-imports': [
        'error',
        { patterns: [{ regex: '^(?!\\./)', message: 'The engine has no dependencies.' }] },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: `MemberExpression[object.name='Math']:not([computed=false][property.name=${exactMathPattern}])`,
          message: 'Only exact Math functions are allowed, so that replays always match.',
        },
        {
          selector: "VariableDeclarator[init.name='Math']",
          message: 'Use Math members directly, so that they can be checked.',
        },
        {
          selector: "BinaryExpression[operator='**'], AssignmentExpression[operator='**=']",
          message: 'The ** operator is not exact. Multiply instead.',
        },
        {
          selector: 'MemberExpression[property.name=/^(localeCompare|toLocaleString)$/]',
          message: 'Results must not depend on the language of the computer.',
        },
      ],
    },
  },
);
