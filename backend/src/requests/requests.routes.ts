import { Router } from 'express';
import { z } from 'zod';
import { ApiError } from '../errors';
import { authenticate, requireRole } from '../auth/auth.middleware';
import {
  approveBookRequest,
  cancelBookRequest,
  createBookRequest,
  fulfillBookRequest,
  listBookRequests,
  listMyBookRequests,
  rejectBookRequest,
} from './requests.service';

export const bookRequestsRouter = Router();

const createSchema = z.object({
  bookId: z.number().int().positive(),
});

/**
 * Yeni: Oxucu boş nüsxəsi olan kitaba sorğu göndərir ("bu kitabı istəyirəm").
 */
bookRequestsRouter.post('/book-requests', authenticate, requireRole('MEMBER'), async (req, res, next) => {
  try {
    const { bookId } = createSchema.parse(req.body);
    const request = await createBookRequest(req.user!.sub, bookId);
    res.status(201).json(request);
  } catch (err) {
    next(toApiError(err));
  }
});

/**
 * Kitabxanaçı panelində sorğuların siyahısı (yalnız kitabxanaçı).
 * ?status=PENDING|APPROVED|ALL — defolt: PENDING + APPROVED.
 */
bookRequestsRouter.get('/book-requests', authenticate, requireRole('LIBRARIAN'), async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? (req.query.status as 'PENDING' | 'APPROVED' | 'ALL') : undefined;
    const requests = await listBookRequests(status);
    res.status(200).json(requests);
  } catch (err) {
    next(err);
  }
});

/**
 * Oxucunun öz sorğuları ("Sorğularım").
 */
bookRequestsRouter.get('/book-requests/mine', authenticate, requireRole('MEMBER'), async (req, res, next) => {
  try {
    const requests = await listMyBookRequests(req.user!.sub);
    res.status(200).json(requests);
  } catch (err) {
    next(err);
  }
});

/**
 * Sorğunu təsdiqləmək (yalnız kitabxanaçı). Bundan sonra oxucu gəlib kitabı götürə bilər.
 */
bookRequestsRouter.post('/book-requests/:id/approve', authenticate, requireRole('LIBRARIAN'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const request = await approveBookRequest(id);
    res.status(200).json(request);
  } catch (err) {
    next(toApiError(err));
  }
});

/**
 * Sorğunu rədd etmək (yalnız kitabxanaçı).
 */
bookRequestsRouter.post('/book-requests/:id/reject', authenticate, requireRole('LIBRARIAN'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const request = await rejectBookRequest(id);
    res.status(200).json(request);
  } catch (err) {
    next(toApiError(err));
  }
});

/**
 * Oxucu gəlib kitabı götürəndə "götürdü" etmək (yalnız kitabxanaçı, yalnız APPROVED sorğular üçün).
 * Sorğu FULFILLED olaraq işarələnir və faktiki verilmə (Loan) yaradılır.
 */
bookRequestsRouter.post('/book-requests/:id/fulfill', authenticate, requireRole('LIBRARIAN'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const loan = await fulfillBookRequest(id);
    res.status(200).json(loan);
  } catch (err) {
    next(toApiError(err));
  }
});

/**
 * Sorğunu ləğv etmək. Oxucu yalnız öz sorğusunu, kitabxanaçı istənilən sorğunu ləğv edə bilər.
 */
bookRequestsRouter.post('/book-requests/:id/cancel', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const request = await cancelBookRequest(id, { role: req.user!.role, memberId: req.user!.sub });
    res.status(200).json(request);
  } catch (err) {
    next(toApiError(err));
  }
});

function toApiError(err: unknown): unknown {
  if (err instanceof z.ZodError) {
    return new ApiError(400, 'BAD_REQUEST', err.issues.map((i) => i.message).join(', '));
  }
  return err;
}
