// R3: Gecikmə cəriməsi gecikən hər gün üçün hər kitaba görə 0,50 AZN-dir.
// Bir kitab üzrə cərimə 10 AZN-dən çox ola bilməz.
export const DAILY_FINE_RATE = 0.5;
export const MAX_FINE_PER_BOOK = 10;

export function calculateFine(dueAt: Date, returnedAt: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  const lateDays = Math.floor((returnedAt.getTime() - dueAt.getTime()) / msPerDay);
  if (lateDays <= 0) return 0;
  const fine = lateDays * DAILY_FINE_RATE;
  return round2(Math.min(fine, MAX_FINE_PER_BOOK));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
