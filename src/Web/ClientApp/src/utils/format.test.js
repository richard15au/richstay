import { countNights, formatCurrency, formatDate, parseAmenities } from './format';

describe('formatCurrency', () => {
  it('formats whole dollars', () => {
    expect(formatCurrency(180)).toBe('$180');
    expect(formatCurrency(0)).toBe('$0');
  });

  it('rounds to the nearest dollar', () => {
    expect(formatCurrency(99.5)).toBe('$100');
  });
});

describe('formatDate', () => {
  it('formats an ISO date without timezone drift', () => {
    expect(formatDate('2026-02-01')).toBe('Feb 1, 2026');
  });

  it('keeps the original value when the date is missing or invalid', () => {
    expect(formatDate('')).toBe('');
    expect(formatDate('not-a-date')).toBe('not-a-date');
  });
});

describe('countNights', () => {
  it('counts nights between two dates', () => {
    expect(countNights('2026-02-01', '2026-02-04')).toBe(3);
  });

  it('returns 0 for same day, reversed or missing dates', () => {
    expect(countNights('2026-02-01', '2026-02-01')).toBe(0);
    expect(countNights('2026-02-04', '2026-02-01')).toBe(0);
    expect(countNights('', '')).toBe(0);
    expect(countNights('not-a-date', '2026-02-04')).toBe(0);
  });
});

describe('parseAmenities', () => {
  it('splits, trims and drops empty entries', () => {
    expect(parseAmenities('Wifi, Kitchen ,, Balcony')).toEqual(['Wifi', 'Kitchen', 'Balcony']);
  });

  it('returns an empty list for an empty string', () => {
    expect(parseAmenities('')).toEqual([]);
  });
});
