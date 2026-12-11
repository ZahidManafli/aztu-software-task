import { calculateFine } from '../../src/loans/fine';

const days = (n: number) => n * 24 * 60 * 60 * 1000;

describe('calculateFine (R3)', () => {
  it('returns 0 when returned on the due date', () => {
    const dueAt = new Date('2026-01-01T00:00:00Z');
    expect(calculateFine(dueAt, dueAt)).toBe(0);
  });

  it('returns 0 when returned before the due date', () => {
    const dueAt = new Date('2026-01-10T00:00:00Z');
    const returnedAt = new Date(dueAt.getTime() - days(2));
    expect(calculateFine(dueAt, returnedAt)).toBe(0);
  });

  // S3: 6 gün gecikmə -> 3,00 AZN
  it('charges 0.50 AZN per late day (S3: 6 days late -> 3.00 AZN)', () => {
    const dueAt = new Date('2026-01-01T00:00:00Z');
    const returnedAt = new Date(dueAt.getTime() + days(6));
    expect(calculateFine(dueAt, returnedAt)).toBe(3.0);
  });

  // S4: 40 gün gecikmə -> 20 AZN deyil, 10 AZN tavanı
  it('caps the fine at 10 AZN per book (S4: 40 days late -> 10 AZN, not 20)', () => {
    const dueAt = new Date('2026-01-01T00:00:00Z');
    const returnedAt = new Date(dueAt.getTime() + days(40));
    expect(calculateFine(dueAt, returnedAt)).toBe(10);
  });

  it('charges exactly 0.50 AZN for one day late', () => {
    const dueAt = new Date('2026-01-01T00:00:00Z');
    const returnedAt = new Date(dueAt.getTime() + days(1));
    expect(calculateFine(dueAt, returnedAt)).toBe(0.5);
  });
});
