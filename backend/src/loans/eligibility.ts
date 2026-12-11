// R2: Bir oxucunun eyni anda ən çox 3 aktiv götürdüyü kitab ola bilər.
export const MAX_ACTIVE_LOANS = 3;
// R4: ödənilməmiş cəriməsi 5 AZN və daha çox olan oxucu yeni kitab götürə bilməz.
export const FINE_BLOCK_THRESHOLD = 5;
// R1: Kitab 14 gün müddətinə verilir. R8: bir dəfə 7 gün uzadıla bilər.
export const LOAN_PERIOD_DAYS = 14;
export const EXTENSION_DAYS = 7;
// R6: Nüsxə qaytarılanda növbədəki ilk oxucuya 48 saatlıq saxlama verilir.
export const HOLD_PERIOD_HOURS = 48;

export type LoanLike = { dueAt: Date; returnedAt: Date | null; bookId?: number };

export function activeLoanCount(loans: LoanLike[]): number {
  return loans.filter((l) => l.returnedAt === null).length;
}

export function hasOverdueLoan(loans: LoanLike[], now: Date = new Date()): boolean {
  return loans.some((l) => l.returnedAt === null && l.dueAt.getTime() < now.getTime());
}

export type BorrowDecision = { allowed: true } | { allowed: false; reason: string };

// Oxucu eyni kitabdan (eyni bookId) eyni anda yalnız bir aktiv nüsxə götürə bilər.
export function hasActiveLoanForBook(activeLoans: LoanLike[], bookId: number): boolean {
  return activeLoans.some((l) => l.returnedAt === null && l.bookId === bookId);
}

// R2 (S1), R4 (S2, S5)
export function canBorrow(
  activeLoans: LoanLike[],
  fineBalance: number,
  now: Date = new Date(),
  bookId?: number,
): BorrowDecision {
  if (activeLoanCount(activeLoans) >= MAX_ACTIVE_LOANS) {
    return { allowed: false, reason: 'LOAN_LIMIT_REACHED' };
  }
  if (hasOverdueLoan(activeLoans, now)) {
    return { allowed: false, reason: 'OVERDUE_LOAN_EXISTS' };
  }
  if (fineBalance >= FINE_BLOCK_THRESHOLD) {
    return { allowed: false, reason: 'FINE_THRESHOLD_EXCEEDED' };
  }
  if (bookId !== undefined && hasActiveLoanForBook(activeLoans, bookId)) {
    return { allowed: false, reason: 'DUPLICATE_BOOK_LOAN' };
  }
  return { allowed: true };
}

export type ExtendDecision = { allowed: true } | { allowed: false; reason: string };

// R8 (S10, S11)
export function canExtend(
  loan: { extended: boolean; dueAt: Date; returnedAt: Date | null },
  hasReservationQueue: boolean,
  now: Date = new Date(),
): ExtendDecision {
  if (loan.returnedAt !== null) {
    return { allowed: false, reason: 'ALREADY_RETURNED' };
  }
  if (loan.extended) {
    return { allowed: false, reason: 'ALREADY_EXTENDED' };
  }
  if (loan.dueAt.getTime() < now.getTime()) {
    return { allowed: false, reason: 'LOAN_OVERDUE' };
  }
  if (hasReservationQueue) {
    return { allowed: false, reason: 'RESERVATION_QUEUE_EXISTS' };
  }
  return { allowed: true };
}
