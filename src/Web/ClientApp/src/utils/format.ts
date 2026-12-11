const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export function formatCurrency(value: number): string {
  return currency.format(value);
}

/** Formats an ISO `YYYY-MM-DD` date without letting the browser timezone shift the day. */
export function formatDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
}

export function countNights(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00`).getTime();
  const end = new Date(`${checkOut}T00:00:00`).getTime();

  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return 0;
  }

  return Math.round((end - start) / 86_400_000);
}

export function parseAmenities(amenities: string): string[] {
  return amenities
    .split(',')
    .map((amenity) => amenity.trim())
    .filter((amenity) => amenity.length > 0);
}
