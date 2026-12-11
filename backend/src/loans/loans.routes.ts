import { Router } from 'express';
import { z } from 'zod';
import { checkoutBook, extendLoan, listActiveLoans, returnLoan } from './loans.service';
import { ApiError } from '../errors';
import { authenticate, requireRole } from '../auth/auth.middleware';

export const loansRouter = Router();

const checkoutSchema = z.object({
  memberId: z.number().int().positive(),
  bookId: z.number().int().positive(),
});

/**
 * Kitabxanaçı panelində "Qaytar" / "Uzat" formaları üçün axtarıla bilən siyahı.
 */
loansRouter.get('/loans/active', authenticate, requireRole('LIBRARIAN'), async (_req, res, next) => {
  try {
    const loans = await listActiveLoans();
    res.json(loans);
  } catch (err) {
    next(err);
  }
});

/**
 * US-4: Kitab vermək (yalnız kitabxanaçı).
 */
loansRouter.post('/loans', authenticate, requireRole('LIBRARIAN'), async (req, res, next) => {
  try {
    const { memberId, bookId } = checkoutSchema.parse(req.body);
    const loan = await checkoutBook(memberId, bookId);
    res.status(201).json(loan);
  } catch (err) {
    next(toApiError(err));
  }
});

/**
 * US-5: Kitabı qaytarmaq (yalnız kitabxanaçı).
 */
loansRouter.post('/loans/:id/return', authenticate, requireRole('LIBRARIAN'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const loan = await returnLoan(id);
    res.status(200).json(loan);
  } catch (err) {
    next(toApiError(err));
  }
});

/**
 * US-6: Kitabı uzatmaq (oxucu özü və ya kitabxanaçı).
 */
loansRouter.post('/loans/:id/extend', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const loan = await extendLoan(id, { role: req.user!.role, memberId: req.user!.sub });
    res.status(200).json(loan);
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
