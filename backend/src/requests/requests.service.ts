import { prisma } from '../db';
import { ApiError, conflict, notFound } from '../errors';
import { Role } from '../auth/auth.service';
import { checkoutBook } from '../loans/loans.service';
import { hasActiveLoanForBook } from '../loans/eligibility';
import {
  canApproveRequest,
  canCancelRequest,
  canCreateRequest,
  canFulfillRequest,
  canRejectRequest,
} from './decision';

const REJECTION_MESSAGES: Record<string, string> = {
  NO_AVAILABLE_COPY: 'Kitabın boş nüsxəsi yoxdur, bunun əvəzinə rezerv növbəsinə yazıla bilərsiniz',
  DUPLICATE_REQUEST: 'Bu kitaba artıq aktiv sorğunuz var',
  ALREADY_BORROWED: 'Bu kitabdan artıq əlinizdə olan nüsxə var',
  NOT_PENDING: 'Sorğu artıq nəzərdən keçirilib',
  NOT_APPROVED: 'Sorğu hələ kitabxanaçı tərəfindən təsdiqlənməyib',
  REQUEST_NOT_ACTIVE: 'Sorğu artıq aktiv deyil',
};

// Yeni: Oxucu boş nüsxəsi olan kitaba sorğu göndərir ("bu kitabı istəyirəm").
// Kitabxanaçı təsdiqləməlidir, yalnız bundan sonra oxucu gəlib kitabı götürə bilər.
export async function createBookRequest(memberId: number, bookId: number) {
  return prisma.$transaction(async (tx) => {
    const member = await tx.member.findUnique({ where: { id: memberId } });
    if (!member) throw notFound('Oxucu');

    const book = await tx.book.findUnique({ where: { id: bookId }, include: { copies: true } });
    if (!book) throw notFound('Kitab');

    const hasAvailableCopy = book.copies.some((c) => c.status === 'AVAILABLE');

    const existingRequests = await tx.bookRequest.findMany({ where: { bookId, memberId } });
    const hasActiveRequest = existingRequests.some((r) => r.status === 'PENDING' || r.status === 'APPROVED');

    const activeLoans = await tx.loan.findMany({
      where: { memberId, returnedAt: null },
      include: { copy: true },
    });
    const hasActiveLoan = hasActiveLoanForBook(
      activeLoans.map((l) => ({ dueAt: l.dueAt, returnedAt: l.returnedAt, bookId: l.copy.bookId })),
      bookId,
    );

    const decision = canCreateRequest({ hasAvailableCopy, hasActiveRequest, hasActiveLoan });
    if (!decision.allowed) {
      throw conflict(decision.reason, REJECTION_MESSAGES[decision.reason] ?? decision.reason);
    }

    return tx.bookRequest.create({ data: { bookId, memberId, status: 'PENDING' } });
  });
}

// Kitabxanaçı panelində sorğuların siyahısı. Defolt olaraq yalnız aktiv
// (PENDING + APPROVED) sorğular göstərilir, 'ALL' ilə bütün tarixçə görünür.
export async function listBookRequests(status?: 'PENDING' | 'APPROVED' | 'ALL') {
  const where =
    status === 'ALL'
      ? {}
      : status
        ? { status }
        : { status: { in: ['PENDING', 'APPROVED'] as ('PENDING' | 'APPROVED')[] } };

  return prisma.bookRequest.findMany({
    where,
    include: { book: true, member: true },
    orderBy: { createdAt: 'asc' },
  });
}

// Oxucunun öz sorğuları ("Sorğularım").
export async function listMyBookRequests(memberId: number) {
  return prisma.bookRequest.findMany({
    where: { memberId },
    include: { book: true },
    orderBy: { createdAt: 'desc' },
  });
}

export async function approveBookRequest(id: number) {
  return prisma.$transaction(async (tx) => {
    const request = await tx.bookRequest.findUnique({ where: { id } });
    if (!request) throw notFound('Sorğu');

    const decision = canApproveRequest(request.status);
    if (!decision.allowed) {
      throw conflict(decision.reason, REJECTION_MESSAGES[decision.reason] ?? decision.reason);
    }

    return tx.bookRequest.update({ where: { id }, data: { status: 'APPROVED' } });
  });
}

export async function rejectBookRequest(id: number) {
  return prisma.$transaction(async (tx) => {
    const request = await tx.bookRequest.findUnique({ where: { id } });
    if (!request) throw notFound('Sorğu');

    const decision = canRejectRequest(request.status);
    if (!decision.allowed) {
      throw conflict(decision.reason, REJECTION_MESSAGES[decision.reason] ?? decision.reason);
    }

    return tx.bookRequest.update({ where: { id }, data: { status: 'REJECTED' } });
  });
}

// Oxucu özü yalnız öz sorğusunu, kitabxanaçı istənilən sorğunu ləğv edə bilər.
export async function cancelBookRequest(id: number, actor: { role: Role; memberId: number }) {
  return prisma.$transaction(async (tx) => {
    const request = await tx.bookRequest.findUnique({ where: { id } });
    if (!request) throw notFound('Sorğu');
    if (actor.role === 'MEMBER' && request.memberId !== actor.memberId) {
      throw new ApiError(403, 'FORBIDDEN', 'Yalnız öz sorğunuzu ləğv edə bilərsiniz');
    }

    const decision = canCancelRequest(request.status);
    if (!decision.allowed) {
      throw conflict(decision.reason, REJECTION_MESSAGES[decision.reason] ?? decision.reason);
    }

    return tx.bookRequest.update({ where: { id }, data: { status: 'CANCELLED' } });
  });
}

// Oxucu gəlib kitabı götürəndə: sorğu əvvəlcə təsdiqlənmiş (APPROVED) olmalıdır,
// yalnız bundan sonra faktiki verilmə (US-4, R1/R2/R4/R6) icra olunur.
export async function fulfillBookRequest(id: number) {
  const request = await prisma.bookRequest.findUnique({ where: { id } });
  if (!request) throw notFound('Sorğu');

  const decision = canFulfillRequest(request.status);
  if (!decision.allowed) {
    throw conflict(decision.reason, REJECTION_MESSAGES[decision.reason] ?? decision.reason);
  }

  const loan = await checkoutBook(request.memberId, request.bookId);
  await prisma.bookRequest.update({ where: { id }, data: { status: 'FULFILLED' } });

  return loan;
}
