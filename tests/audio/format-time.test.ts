import { describe, expect, it } from 'vitest';
import { formatTime } from '@/lib/utils/format-time';

// The seek bar shows positions as m:ss. Seconds are floored, not rounded,
// so the clock never reads ahead of what has actually played.
describe('formatTime', () => {
  it.each([
    [0, '0:00'],
    [9.9, '0:09'],
    [61, '1:01'],
    [600, '10:00'],
  ])('formats %s seconds as %s', (s, expected) => {
    expect(formatTime(s)).toBe(expected);
  });
});
