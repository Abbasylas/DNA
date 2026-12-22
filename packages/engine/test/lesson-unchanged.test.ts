import { expect, test } from 'vitest';
import { warmthShifts } from './warmth-shift.ts';

test('without a change, the population stays about the same', () => {
  const shifts = warmthShifts({});
  expect(shifts.filter((shift) => Math.abs(shift) < 1.5).length).toBeGreaterThanOrEqual(19);
});
