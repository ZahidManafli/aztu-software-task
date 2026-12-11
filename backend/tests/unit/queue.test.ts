import {
  canCheckoutHeldCopy,
  canReserve,
  nextWaiting,
  queuePosition,
  ReservationRecord,
  sweepExpiredHold,
} from '../../src/reservations/queue';

const now = new Date('2026-06-15T12:00:00Z');
const hours = (n: number) => n * 60 * 60 * 1000;

const AYNUR_ID = 1;
const RESAD_ID = 2;

function reservation(
  id: number,
  memberId: number,
  status: ReservationRecord['status'],
  createdOffsetMin: number,
): ReservationRecord {
  return { id, bookId: 100, memberId, status, createdAt: new Date(now.getTime() + createdOffsetMin * 60000) };
}

describe('reservation queue (R5, R6)', () => {
  // S6: növbədə əvvəl Aynur, sonra Rəşad yazılıb -> nüsxə Aynura saxlanılır, Rəşad növbədə qalır
  it('keeps FIFO order: Aynur before Rəşad (S6)', () => {
    const reservations = [
      reservation(1, AYNUR_ID, 'WAITING', 0),
      reservation(2, RESAD_ID, 'WAITING', 5),
    ];
    const next = nextWaiting(reservations, 100);
    expect(next?.memberId).toBe(AYNUR_ID);
    expect(queuePosition(reservations, 100, 2)).toBe(2);
  });

  // S7: Aynurun saxlaması bitib, nüsxə Rəşada saxlanılır
  it('promotes the next waiting member when a hold expires (S7)', () => {
    const waiting = [reservation(2, RESAD_ID, 'WAITING', 5)];
    const expiredHold = {
      copyId: 10,
      bookId: 100,
      holdReservationId: 1,
      holdExpiresAt: new Date(now.getTime() - hours(1)),
    };
    const outcome = sweepExpiredHold(expiredHold, waiting, now);
    expect(outcome).toEqual({ expiredReservationId: 1, nextReservation: waiting[0] });
  });

  it('does nothing when the hold has not expired yet', () => {
    const waiting = [reservation(2, RESAD_ID, 'WAITING', 5)];
    const activeHold = {
      copyId: 10,
      bookId: 100,
      holdReservationId: 1,
      holdExpiresAt: new Date(now.getTime() + hours(1)),
    };
    expect(sweepExpiredHold(activeHold, waiting, now)).toBeNull();
  });

  it('frees the copy when the queue is empty after expiry', () => {
    const expiredHold = {
      copyId: 10,
      bookId: 100,
      holdReservationId: 1,
      holdExpiresAt: new Date(now.getTime() - hours(1)),
    };
    const outcome = sweepExpiredHold(expiredHold, [], now);
    expect(outcome).toEqual({ expiredReservationId: 1, nextReservation: null });
  });

  // S8: saxlanılmış nüsxəni növbədə olmayan başqa oxucu götürə bilməz
  it('rejects checkout of a held copy by a member other than the holder (S8)', () => {
    const copy = { status: 'HELD' as const, holdMemberId: AYNUR_ID, holdExpiresAt: new Date(now.getTime() + hours(1)) };
    expect(canCheckoutHeldCopy(copy, RESAD_ID, now)).toEqual({
      allowed: false,
      reason: 'HELD_FOR_ANOTHER_MEMBER',
    });
  });

  it('allows the holder to check out their held copy within the hold window', () => {
    const copy = { status: 'HELD' as const, holdMemberId: AYNUR_ID, holdExpiresAt: new Date(now.getTime() + hours(1)) };
    expect(canCheckoutHeldCopy(copy, AYNUR_ID, now)).toEqual({ allowed: true });
  });

  it('rejects checkout once the hold has expired, even for the holder', () => {
    const copy = { status: 'HELD' as const, holdMemberId: AYNUR_ID, holdExpiresAt: new Date(now.getTime() - hours(1)) };
    expect(canCheckoutHeldCopy(copy, AYNUR_ID, now)).toEqual({ allowed: false, reason: 'HOLD_EXPIRED' });
  });

  it('rejects checkout of a copy that is already loaned out', () => {
    const copy = { status: 'LOANED' as const };
    expect(canCheckoutHeldCopy(copy, AYNUR_ID, now)).toEqual({ allowed: false, reason: 'COPY_NOT_AVAILABLE' });
  });
});

describe('canReserve (R7)', () => {
  it('rejects a reservation when the book has an available copy', () => {
    const decision = canReserve({ hasAvailableCopy: true, hasActiveReservation: false, alreadyHoldsCopy: false });
    expect(decision).toEqual({ allowed: false, reason: 'COPY_AVAILABLE' });
  });

  it('rejects a second active reservation for the same book', () => {
    const decision = canReserve({ hasAvailableCopy: false, hasActiveReservation: true, alreadyHoldsCopy: false });
    expect(decision).toEqual({ allowed: false, reason: 'DUPLICATE_RESERVATION' });
  });

  it('rejects a reservation when the member already holds a copy of the book', () => {
    const decision = canReserve({ hasAvailableCopy: false, hasActiveReservation: false, alreadyHoldsCopy: true });
    expect(decision).toEqual({ allowed: false, reason: 'ALREADY_HOLDS_COPY' });
  });

  it('allows the reservation otherwise', () => {
    const decision = canReserve({ hasAvailableCopy: false, hasActiveReservation: false, alreadyHoldsCopy: false });
    expect(decision).toEqual({ allowed: true });
  });
});
