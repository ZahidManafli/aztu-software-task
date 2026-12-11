import { canBorrow, canExtend, LoanLike } from '../../src/loans/eligibility';

const now = new Date('2026-06-15T00:00:00Z');
const days = (n: number) => n * 24 * 60 * 60 * 1000;

function loan(dueAtOffsetDays: number, returnedAt: Date | null = null, bookId?: number): LoanLike {
  return { dueAt: new Date(now.getTime() + days(dueAtOffsetDays)), returnedAt, bookId };
}

describe('canBorrow (R2, R4)', () => {
  // S1: 3 aktiv kitab -> 4-cü verilmə rədd olunur
  it('rejects a 4th loan when the member already has 3 active loans (S1)', () => {
    const activeLoans = [loan(5), loan(5), loan(5)];
    const decision = canBorrow(activeLoans, 0, now);
    expect(decision).toEqual({ allowed: false, reason: 'LOAN_LIMIT_REACHED' });
  });

  it('allows borrowing with fewer than 3 active loans and no issues', () => {
    const activeLoans = [loan(5), loan(5)];
    expect(canBorrow(activeLoans, 0, now)).toEqual({ allowed: true });
  });

  // S2: vaxtı keçmiş kitabı olan oxucu başqa kitab götürə bilməz
  it('rejects when the member has an overdue loan (S2)', () => {
    const activeLoans = [loan(-1)];
    const decision = canBorrow(activeLoans, 0, now);
    expect(decision).toEqual({ allowed: false, reason: 'OVERDUE_LOAN_EXISTS' });
  });

  // S5: ödənilməmiş cərimə 5 AZN olduqda verilmə rədd olunur
  it('rejects when unpaid fine is 5 AZN or more (S5)', () => {
    const decision = canBorrow([], 5.0, now);
    expect(decision).toEqual({ allowed: false, reason: 'FINE_THRESHOLD_EXCEEDED' });
  });

  it('allows borrowing when unpaid fine is just under 5 AZN', () => {
    expect(canBorrow([], 4.99, now)).toEqual({ allowed: true });
  });

  // Oxucu eyni kitabdan artıq aktiv nüsxə götürübsə, ikinci nüsxə verilmir
  it('rejects a second loan of the same book to the same member', () => {
    const activeLoans = [loan(5, null, 42)];
    expect(canBorrow(activeLoans, 0, now, 42)).toEqual({
      allowed: false,
      reason: 'DUPLICATE_BOOK_LOAN',
    });
  });

  it('allows borrowing a different book while holding another one', () => {
    const activeLoans = [loan(5, null, 42)];
    expect(canBorrow(activeLoans, 0, now, 99)).toEqual({ allowed: true });
  });
});

describe('canExtend (R8)', () => {
  const activeLoan = { extended: false, dueAt: new Date(now.getTime() + days(3)), returnedAt: null };

  it('allows a first extension when not overdue and no reservation queue', () => {
    expect(canExtend(activeLoan, false, now)).toEqual({ allowed: true });
  });

  // S10: rezerv növbəsi varsa uzatma rədd olunur
  it('rejects extension when the book has a reservation queue (S10)', () => {
    expect(canExtend(activeLoan, true, now)).toEqual({
      allowed: false,
      reason: 'RESERVATION_QUEUE_EXISTS',
    });
  });

  // S11: kitab artıq bir dəfə uzadılıbsa, ikinci uzatma rədd olunur
  it('rejects a second extension (S11)', () => {
    const extended = { ...activeLoan, extended: true };
    expect(canExtend(extended, false, now)).toEqual({ allowed: false, reason: 'ALREADY_EXTENDED' });
  });

  it('rejects extension when the loan is already overdue', () => {
    const overdue = { ...activeLoan, dueAt: new Date(now.getTime() - days(1)) };
    expect(canExtend(overdue, false, now)).toEqual({ allowed: false, reason: 'LOAN_OVERDUE' });
  });

  it('rejects extension when the loan is already returned', () => {
    const returned = { ...activeLoan, returnedAt: now };
    expect(canExtend(returned, false, now)).toEqual({ allowed: false, reason: 'ALREADY_RETURNED' });
  });
});
