import { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { ApiError, conflict, notFound } from '../errors';
import { Role } from '../auth/auth.service';
import { promoteNextInQueueTx } from '../reservations/reservations.service';
import { calculateFine } from './fine';
import { canBorrow, canExtend, EXTENSION_DAYS, LOAN_PERIOD_DAYS } from './eligibility';

const BORROW_REJECTION_MESSAGES: Record<string, string> = {
  LOAN_LIMIT_REACHED: 'Oxucunun 3 aktiv kitab limiti dolub',
  OVERDUE_LOAN_EXISTS: 'Oxucunun vaxtı keçmiş kitabı var',
  FINE_THRESHOLD_EXCEEDED: 'Oxucunun ödənilməmiş cəriməsi 5 AZN və daha çoxdur',
  DUPLICATE_BOOK_LOAN: 'Oxucunun bu kitabdan artıq götürdüyü nüsxəsi var',
};

const EXTEND_REJECTION_MESSAGES: Record<string, string> = {
  ALREADY_RETURNED: 'Kitab artıq qaytarılıb',
  ALREADY_EXTENDED: 'Kitab artıq bir dəfə uzadılıb',
  LOAN_OVERDUE: 'Kitabın vaxtı keçib, uzatmaq olmaz',
  RESERVATION_QUEUE_EXISTS: 'Kitabın rezerv növbəsi var, uzatmaq olmaz',
};

const DAY_MS = 24 * 60 * 60 * 1000;

// US-4: Kitab vermək (R1, R2, R4, R6). S9: eyni anda gələn sorğular MySQL sətir
// kilidi (SELECT ... FOR UPDATE) ilə seriyalaşdırılır, yalnız biri uğur qazanır.
export async function checkoutBook(memberId: number, bookId: number) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM \`Member\` WHERE id = ${memberId} FOR UPDATE`;
    const member = await tx.member.findUnique({ where: { id: memberId } });
    if (!member) throw notFound('Oxucu');

    const book = await tx.book.findUnique({ where: { id: bookId } });
    if (!book) throw notFound('Kitab');

    const now = new Date();
    const activeLoans = await tx.loan.findMany({
      where: { memberId, returnedAt: null },
      include: { copy: true },
    });
    const decision = canBorrow(
      activeLoans.map((l) => ({ dueAt: l.dueAt, returnedAt: l.returnedAt, bookId: l.copy.bookId })),
      member.fineBalance.toNumber(),
      now,
      bookId,
    );
    if (!decision.allowed) {
      throw conflict(decision.reason, BORROW_REJECTION_MESSAGES[decision.reason] ?? decision.reason);
    }

    // R6: nüsxə başqasına saxlanılıbsa, yalnız həmin oxucuya verilə bilər.
    const heldCopies = await tx.copy.findMany({
      where: { bookId, status: 'HELD' },
      include: { heldReservation: true },
    });
    const heldForMember = heldCopies.find(
      (c) =>
        c.heldReservation &&
        c.heldReservation.memberId === memberId &&
        c.holdExpiresAt !== null &&
        c.holdExpiresAt.getTime() >= now.getTime(),
    );

    let copyId: number;
    if (heldForMember && heldForMember.heldReservation) {
      copyId = heldForMember.id;
      await tx.reservation.update({
        where: { id: heldForMember.heldReservation.id },
        data: { status: 'FULFILLED', heldCopyId: null },
      });
      await tx.copy.update({
        where: { id: copyId },
        data: { status: 'LOANED', holdExpiresAt: null },
      });
    } else {
      const availableRows = await tx.$queryRaw<{ id: number }[]>`
        SELECT id FROM \`Copy\` WHERE bookId = ${bookId} AND status = 'AVAILABLE' ORDER BY id LIMIT 1 FOR UPDATE
      `;
      if (availableRows.length === 0) {
        throw conflict('NO_AVAILABLE_COPY', 'Kitabın boş nüsxəsi yoxdur');
      }
      copyId = availableRows[0].id;
      await tx.copy.update({ where: { id: copyId }, data: { status: 'LOANED' } });
    }

    const dueAt = new Date(now.getTime() + LOAN_PERIOD_DAYS * DAY_MS);
    return tx.loan.create({ data: { copyId, memberId, dueAt } });
  });
}

// US-5: Kitabı qaytarmaq (R3, R6).
export async function returnLoan(loanId: number) {
  return prisma.$transaction(async (tx) => {
    const loan = await tx.loan.findUnique({ where: { id: loanId }, include: { copy: true } });
    if (!loan) throw notFound('Verilmə qeydi');
    if (loan.returnedAt) throw conflict('ALREADY_RETURNED', 'Kitab artıq qaytarılıb');

    const now = new Date();
    const fineAmount = calculateFine(loan.dueAt, now);

    await tx.loan.update({
      where: { id: loanId },
      data: { returnedAt: now, fineAmount },
    });

    if (fineAmount > 0) {
      await tx.member.update({
        where: { id: loan.memberId },
        data: { fineBalance: { increment: fineAmount } },
      });
    }

    const promotion = await promoteNextInQueueTx(tx, loan.copyId, loan.copy.bookId, now);

    return tx.loan.findUniqueOrThrow({
      where: { id: loanId },
      include: { copy: true, member: true },
    }).then((updated) => ({ ...updated, reservationPromoted: promotion.promotedReservationId }));
  });
}

// US-6: Kitabı uzatmaq (R8). Oxucu yalnız öz kitabını uzada bilər,
// kitabxanaçı istənilən kitabı uzada bilər.
export async function extendLoan(loanId: number, actor: { role: Role; memberId: number }) {
  return prisma.$transaction(async (tx) => {
    const loan = await tx.loan.findUnique({ where: { id: loanId }, include: { copy: true } });
    if (!loan) throw notFound('Verilmə qeydi');
    if (actor.role === 'MEMBER' && loan.memberId !== actor.memberId) {
      throw new ApiError(403, 'FORBIDDEN', 'Yalnız öz kitabınızı uzada bilərsiniz');
    }

    const reservationCount = await tx.reservation.count({
      where: { bookId: loan.copy.bookId, status: { in: ['WAITING', 'HELD'] } },
    });

    const decision = canExtend(loan, reservationCount > 0);
    if (!decision.allowed) {
      throw conflict(decision.reason, EXTEND_REJECTION_MESSAGES[decision.reason] ?? decision.reason);
    }

    const newDueAt = new Date(loan.dueAt.getTime() + EXTENSION_DAYS * DAY_MS);
    return tx.loan.update({
      where: { id: loanId },
      data: { dueAt: newDueAt, extended: true },
    });
  });
}

// Kitabxanaçı panelində "Verilmə ID" seçimi üçün: hələ qaytarılmamış verilmələr.
export async function listActiveLoans() {
  return prisma.loan.findMany({
    where: { returnedAt: null },
    include: { copy: { include: { book: true } }, member: true },
    orderBy: { loanedAt: 'desc' },
  });
}

// US-9: Cərimənin ödənilməsi (R4).
export async function payFine(memberId: number, amount: number) {
  const member = await prisma.member.findUnique({ where: { id: memberId } });
  if (!member) throw notFound('Oxucu');

  const newBalance = member.fineBalance.minus(amount);
  const clamped = newBalance.lessThan(0) ? new Prisma.Decimal(0) : newBalance;

  return prisma.member.update({
    where: { id: memberId },
    data: { fineBalance: clamped },
  });
}
