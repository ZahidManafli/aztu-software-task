import type { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { ApiError, conflict, notFound } from '../errors';
import { Role } from '../auth/auth.service';
import { canReserve, HOLD_DURATION_MS, nextWaiting, queuePosition, ReservationRecord } from './queue';

type TxClient = Prisma.TransactionClient;

const REJECTION_MESSAGES: Record<string, string> = {
  COPY_AVAILABLE: 'Kitabın boş nüsxəsi var, rezerv etməyə ehtiyac yoxdur',
  DUPLICATE_RESERVATION: 'Bu kitaba artıq aktiv rezerviniz var',
  ALREADY_HOLDS_COPY: 'Artıq bu kitabdan nüsxəniz var, rezerv edə bilməzsiniz',
  RESERVATION_NOT_ACTIVE: 'Rezerv artıq aktiv deyil',
};

// US-7: Rezerv növbəsinə yazılmaq (R5, R7).
export async function createReservation(memberId: number, bookId: number) {
  return prisma.$transaction(async (tx) => {
    const member = await tx.member.findUnique({ where: { id: memberId } });
    if (!member) throw notFound('Oxucu');
    const book = await tx.book.findUnique({ where: { id: bookId } });
    if (!book) throw notFound('Kitab');

    const copies = await tx.copy.findMany({ where: { bookId } });
    const hasAvailableCopy = copies.some((c) => c.status === 'AVAILABLE');

    const bookReservations = await tx.reservation.findMany({ where: { bookId } });
    const hasActiveReservation = bookReservations.some(
      (r) => r.memberId === memberId && (r.status === 'WAITING' || r.status === 'HELD'),
    );

    const activeLoans = await tx.loan.findMany({
      where: { memberId, returnedAt: null },
      include: { copy: true },
    });
    const alreadyHoldsCopy = activeLoans.some((l) => l.copy.bookId === bookId);

    const decision = canReserve({ hasAvailableCopy, hasActiveReservation, alreadyHoldsCopy });
    if (!decision.allowed) {
      throw conflict(decision.reason, REJECTION_MESSAGES[decision.reason] ?? decision.reason);
    }

    const reservation = await tx.reservation.create({
      data: { bookId, memberId, status: 'WAITING' },
    });

    const allReservations: ReservationRecord[] = [...bookReservations, reservation];
    const position = queuePosition(allReservations, bookId, reservation.id);

    return { ...reservation, queuePosition: position };
  });
}

// US-8: Rezervi ləğv etmək. Oxucu yalnız öz rezervini ləğv edə bilər,
// kitabxanaçı istənilən rezervi ləğv edə bilər.
export async function cancelReservation(reservationId: number, actor: { role: Role; memberId: number }) {
  return prisma.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({ where: { id: reservationId } });
    if (!reservation) throw notFound('Rezerv');
    if (actor.role === 'MEMBER' && reservation.memberId !== actor.memberId) {
      throw new ApiError(403, 'FORBIDDEN', 'Yalnız öz rezervinizi ləğv edə bilərsiniz');
    }
    if (reservation.status !== 'WAITING' && reservation.status !== 'HELD') {
      throw conflict('RESERVATION_NOT_ACTIVE', REJECTION_MESSAGES.RESERVATION_NOT_ACTIVE);
    }

    const wasHolding = reservation.status === 'HELD' && reservation.heldCopyId !== null;

    await tx.reservation.update({
      where: { id: reservation.id },
      data: { status: 'CANCELLED', heldCopyId: null },
    });

    if (wasHolding && reservation.heldCopyId !== null) {
      await promoteNextInQueueTx(tx, reservation.heldCopyId, reservation.bookId, new Date());
    }

    return tx.reservation.findUniqueOrThrow({ where: { id: reservation.id } });
  });
}

// S7: saxlama müddəti bitmiş rezervləri yoxlayıb növbəni irəli sürür.
export async function sweepExpiredHolds(now: Date = new Date()) {
  const expiredCopies = await prisma.copy.findMany({
    where: { status: 'HELD', holdExpiresAt: { lt: now } },
  });

  const results = [];
  for (const copy of expiredCopies) {
    const outcome = await prisma.$transaction(async (tx) => {
      const freshCopy = await tx.copy.findUnique({ where: { id: copy.id } });
      if (!freshCopy || freshCopy.status !== 'HELD' || !freshCopy.holdExpiresAt) return null;
      if (freshCopy.holdExpiresAt.getTime() >= now.getTime()) return null;

      const expiredReservation = await tx.reservation.findFirst({
        where: { heldCopyId: freshCopy.id, status: 'HELD' },
      });
      if (expiredReservation) {
        await tx.reservation.update({
          where: { id: expiredReservation.id },
          data: { status: 'EXPIRED', heldCopyId: null },
        });
      }

      return promoteNextInQueueTx(tx, freshCopy.id, freshCopy.bookId, now);
    });
    if (outcome) results.push(outcome);
  }
  return results;
}

// R6: Nüsxə sərbəst qalanda (qaytarılanda, ləğv olunanda, saxlama bitəndə) növbədəki
// növbəti oxucuya keçirilir; növbə yoxdursa nüsxə sərbəst olur.
export async function promoteNextInQueueTx(
  tx: TxClient,
  copyId: number,
  bookId: number,
  now: Date,
): Promise<{ copyId: number; promotedReservationId: number | null }> {
  const waitingReservations = await tx.reservation.findMany({
    where: { bookId, status: 'WAITING' },
    orderBy: { createdAt: 'asc' },
  });
  const next = nextWaiting(waitingReservations as ReservationRecord[], bookId);

  if (next) {
    const holdExpiresAt = new Date(now.getTime() + HOLD_DURATION_MS);
    await tx.copy.update({
      where: { id: copyId },
      data: { status: 'HELD', holdExpiresAt },
    });
    await tx.reservation.update({
      where: { id: next.id },
      data: { status: 'HELD', heldCopyId: copyId },
    });
    return { copyId, promotedReservationId: next.id };
  }

  await tx.copy.update({
    where: { id: copyId },
    data: { status: 'AVAILABLE', holdExpiresAt: null },
  });
  return { copyId, promotedReservationId: null };
}
