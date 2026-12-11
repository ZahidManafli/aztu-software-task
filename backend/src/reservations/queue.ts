import { HOLD_PERIOD_HOURS } from '../loans/eligibility';

export const HOLD_DURATION_MS = HOLD_PERIOD_HOURS * 60 * 60 * 1000;

export type ReservationStatusLike = 'WAITING' | 'HELD' | 'FULFILLED' | 'CANCELLED' | 'EXPIRED';

export type ReservationRecord = {
  id: number;
  bookId: number;
  memberId: number;
  status: ReservationStatusLike;
  createdAt: Date;
};

// R5: Növbə gəliş sırası ilə işləyir (FIFO).
export function waitingQueue(reservations: ReservationRecord[], bookId: number): ReservationRecord[] {
  return reservations
    .filter((r) => r.bookId === bookId && r.status === 'WAITING')
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

export function nextWaiting(reservations: ReservationRecord[], bookId: number): ReservationRecord | null {
  return waitingQueue(reservations, bookId)[0] ?? null;
}

// US-7: "Növbədəki yer nömrəsi cavabda göstərilir."
export function queuePosition(
  reservations: ReservationRecord[],
  bookId: number,
  reservationId: number,
): number {
  const ordered = reservations
    .filter((r) => r.bookId === bookId && (r.status === 'WAITING' || r.status === 'HELD'))
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const idx = ordered.findIndex((r) => r.id === reservationId);
  return idx === -1 ? -1 : idx + 1;
}

export type ReserveDecision = { allowed: true } | { allowed: false; reason: string };

// R7 (and US-7's "copy available" rejection)
export function canReserve(params: {
  hasAvailableCopy: boolean;
  hasActiveReservation: boolean;
  alreadyHoldsCopy: boolean;
}): ReserveDecision {
  if (params.hasAvailableCopy) {
    return { allowed: false, reason: 'COPY_AVAILABLE' };
  }
  if (params.hasActiveReservation) {
    return { allowed: false, reason: 'DUPLICATE_RESERVATION' };
  }
  if (params.alreadyHoldsCopy) {
    return { allowed: false, reason: 'ALREADY_HOLDS_COPY' };
  }
  return { allowed: true };
}

export type CopyLike = {
  status: 'AVAILABLE' | 'LOANED' | 'HELD';
  holdMemberId?: number | null;
  holdExpiresAt?: Date | null;
};

export type CheckoutHeldDecision = { allowed: true } | { allowed: false; reason: string };

// R6 (S8): saxlanılmış nüsxəni yalnız həmin oxucu götürə bilər.
export function canCheckoutHeldCopy(
  copy: CopyLike,
  memberId: number,
  now: Date = new Date(),
): CheckoutHeldDecision {
  if (copy.status === 'LOANED') {
    return { allowed: false, reason: 'COPY_NOT_AVAILABLE' };
  }
  if (copy.status === 'HELD') {
    if (copy.holdMemberId !== memberId) {
      return { allowed: false, reason: 'HELD_FOR_ANOTHER_MEMBER' };
    }
    if (copy.holdExpiresAt && copy.holdExpiresAt.getTime() < now.getTime()) {
      return { allowed: false, reason: 'HOLD_EXPIRED' };
    }
    return { allowed: true };
  }
  return { allowed: true };
}

export type HoldState = {
  copyId: number;
  bookId: number;
  holdReservationId: number;
  holdExpiresAt: Date;
};

export type SweepOutcome = {
  expiredReservationId: number;
  nextReservation: ReservationRecord | null;
} | null;

// R6 (S7): saxlama müddəti bitəndə nüsxə növbədəki növbəti oxucuya keçir.
export function sweepExpiredHold(
  hold: HoldState,
  reservations: ReservationRecord[],
  now: Date = new Date(),
): SweepOutcome {
  if (hold.holdExpiresAt.getTime() >= now.getTime()) {
    return null;
  }
  const next = nextWaiting(reservations, hold.bookId);
  return { expiredReservationId: hold.holdReservationId, nextReservation: next };
}
