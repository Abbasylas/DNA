import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { expect, test } from 'vitest';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const eslint = new ESLint({ cwd: root });

async function errorsIn(code: string): Promise<number> {
  const [result] = await eslint.lintText(code, { filePath: `${root}packages/engine/src/example.ts` });
  return result?.errorCount ?? -1;
}

// These keep replays exact, so it matters that the linter really catches them.
test.each([
  'export const a = Math.random();',
  'export const a = Math.sin(1);',
  "export const a = Math['pow'](2, 3);",
  'export const { cos } = Math;',
  'export const a = 2 ** 3;',
  'export const a = Date.now();',
  "export const a = ['b', 'a'].sort((x, y) => x.localeCompare(y));",
  "import { hash } from 'node:crypto';\nexport const a = hash;",
])('refuses %s', async (code) => {
  expect(await errorsIn(code)).toBeGreaterThan(0);
});

test('allows exact math', async () => {
  expect(await errorsIn('export const a = Math.sqrt(2) * Math.floor(3.5);\n')).toBe(0);
});
