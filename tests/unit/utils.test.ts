import { describe, expect, it } from 'vitest';
import { nightsBetween, toDateOnly } from '../../src/utils/date';
import { seatLabels } from '../../src/modules/bus/bus.constant';
import { slugify } from '../../src/utils/slug';

describe('date utils', () => {
  it('counts nights between dates', () => {
    expect(nightsBetween(toDateOnly('2027-01-10'), toDateOnly('2027-01-13'))).toBe(3);
  });
});

describe('seat labels', () => {
  it('builds a row x column layout', () => {
    const layout = seatLabels(2, 3);
    expect(layout).toEqual([['A1', 'A2', 'A3'], ['B1', 'B2', 'B3']]);
  });
});

describe('slugify', () => {
  it('makes url safe slugs', () => {
    expect(slugify("Cox's Bazar Beach Hotel")).toBe('coxs-bazar-beach-hotel');
  });
});
