import { Router } from 'express';
import { z } from 'zod';
import { cancelReservation, createReservation, sweepExpiredHolds } from './reservations.service';
import { ApiError, badRequest } from '../errors';
import { authenticate, requireRole } from '../auth/auth.middleware';

export const reservationsRouter = Router();

const createSchema = z.object({
  memberId: z.number().int().positive().optional(),
  bookId: z.number().int().positive(),
});

/**
 * US-7: Rezerv növbəsinə yazılmaq. Oxucu yalnız özü üçün rezerv edə bilər
 * (memberId tokendən götürülür), kitabxanaçı istənilən oxucu üçün rezerv edə bilər.
 */
reservationsRouter.post('/reservations', authenticate, async (req, res, next) => {
  try {
    const { memberId, bookId } = createSchema.parse(req.body);
    const effectiveMemberId = req.user!.role === 'MEMBER' ? req.user!.sub : memberId;
    if (!effectiveMemberId) {
      throw badRequest('memberId göstərilməlidir');
    }
    const reservation = await createReservation(effectiveMemberId, bookId);
    res.status(201).json(reservation);
  } catch (err) {
    next(toApiError(err));
  }
});

/**
 * US-8: Rezervi ləğv etmək.
 */
reservationsRouter.post('/reservations/:id/cancel', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const reservation = await cancelReservation(id, { role: req.user!.role, memberId: req.user!.sub });
    res.status(200).json(reservation);
  } catch (err) {
    next(toApiError(err));
  }
});

/**
 * S7: Saxlama müddəti bitmiş rezervləri yoxlayır və növbəni irəli sürür (yalnız kitabxanaçı).
 * Əməliyyat sistemində bu, planlaşdırılmış (cron) tapşırıq tərəfindən çağırılır.
 */
reservationsRouter.post('/reservations/sweep', authenticate, requireRole('LIBRARIAN'), async (_req, res, next) => {
  try {
    const result = await sweepExpiredHolds();
    res.status(200).json({ processed: result.length, result });
  } catch (err) {
    next(err);
  }
});

function toApiError(err: unknown): unknown {
  if (err instanceof z.ZodError) {
    return new ApiError(400, 'BAD_REQUEST', err.issues.map((i) => i.message).join(', '));
  }
  return err;
}
