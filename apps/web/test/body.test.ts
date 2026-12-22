import { expect, test } from 'vitest';
import { bodyFor, keyExamples, type Visible } from '../src/island/body.ts';
import { TRAITS } from '../src/island/traits.ts';

const slowSmall: Visible = { speed: 0.6, size: 0.7, sensing: 25, warmth: 9, stored: 0.1 };
const fastLarge: Visible = { speed: 2.4, size: 1.5, sensing: 95, warmth: 27, stored: 0.9 };

test.each(TRAITS)('looking at %s shows that trait and hides the others', (trait) => {
  const gene = trait === 'sight' ? 'sensing' : trait === 'hunger' ? 'stored' : trait;
  // Everything differs except the chosen trait.
  expect(bodyFor({ ...fastLarge, [gene]: slowSmall[gene] }, trait)).toEqual(bodyFor(slowSmall, trait));
  expect(bodyFor(fastLarge, trait)).not.toEqual(bodyFor(slowSmall, trait));
});

test.each(TRAITS)('every example in the key for %s looks different', (trait) => {
  const looks = keyExamples(trait).map((example) => JSON.stringify(bodyFor(example, trait)));
  expect(new Set(looks).size).toBe(5);
});

test('body shape does not change the area', () => {
  const areas = keyExamples('warmth').map((example) => {
    const { halfLength, halfWidth } = bodyFor(example, 'warmth');
    return halfLength * halfWidth;
  });
  for (const area of areas) expect(area).toBeCloseTo(1, 10);
});

test('eyes stay inside the body', () => {
  for (const trait of TRAITS) {
    for (const example of [...keyExamples(trait), { ...fastLarge, sensing: 150 }]) {
      const { eye, halfWidth } = bodyFor(example, trait);
      expect(eye).toBeLessThan(halfWidth);
    }
  }
});
