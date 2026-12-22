import { expect, test } from 'vitest';
import { warmthShifts } from './warmth-shift.ts';

test('cooling by 8 degrees makes the population prefer colder places', () => {
  const shifts = warmthShifts({ temperature: 12 });
  expect(shifts.some(Number.isNaN)).toBe(false);
  expect(shifts.filter((shift) => shift < -2).length).toBeGreaterThanOrEqual(19);
});
