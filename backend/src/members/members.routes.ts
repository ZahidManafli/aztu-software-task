import { Router } from 'express';
import { z } from 'zod';
import {
  getMemberLoans,
  getMemberOrThrow,
  getMemberReservations,
  listMembers,
  registerMember,
} from './members.service';
import { payFine } from '../loans/loans.service';
import { ApiError } from '../errors';
import { authenticate, requireRole } from '../auth/auth.middleware';

export const membersRouter = Router();

const registerSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
});

/**
 * US-3: Oxucu qeydiyyatı (yalnız kitabxanaçı).
 */
membersRouter.post('/members', authenticate, requireRole('LIBRARIAN'), async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const member = await registerMember(input);
    const { passwordHash: _passwordHash, ...safeMember } = member;
    res.status(201).json(safeMember);
  } catch (err) {
    next(toApiError(err));
  }
});

/**
 * Bütün oxucuların siyahısı (yalnız kitabxanaçı paneli üçün).
 */
membersRouter.get('/members', authenticate, requireRole('LIBRARIAN'), async (_req, res, next) => {
  try {
    const members = await listMembers();
    res.status(200).json(members.map(({ passwordHash: _passwordHash, ...m }) => m));
  } catch (err) {
    next(err);
  }
});

membersRouter.get('/members/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (req.user!.role === 'MEMBER' && req.user!.sub !== id) {
      throw new ApiError(403, 'FORBIDDEN', 'Yalnız öz profilinizə baxa bilərsiniz');
    }
    const member = await getMemberOrThrow(id);
    const { passwordHash: _passwordHash, ...safeMember } = member;
    res.status(200).json(safeMember);
  } catch (err) {
    next(err);
  }
});

membersRouter.get('/members/:id/loans', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (req.user!.role === 'MEMBER' && req.user!.sub !== id) {
      throw new ApiError(403, 'FORBIDDEN', 'Yalnız öz verilmələrinizə baxa bilərsiniz');
    }
    const loans = await getMemberLoans(id);
    res.status(200).json(loans);
  } catch (err) {
    next(err);
  }
});

membersRouter.get('/members/:id/reservations', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (req.user!.role === 'MEMBER' && req.user!.sub !== id) {
      throw new ApiError(403, 'FORBIDDEN', 'Yalnız öz rezervlərinizə baxa bilərsiniz');
    }
    const reservations = await getMemberReservations(id);
    res.status(200).json(reservations);
  } catch (err) {
    next(err);
  }
});

const payFineSchema = z.object({
  amount: z.number().positive(),
});

/**
 * US-9: Cərimənin ödənilməsi. Oxucu yalnız öz cəriməsini ödəyə bilər,
 * kitabxanaçı istənilən oxucunun cəriməsini qeydə ala bilər.
 */
membersRouter.post('/members/:id/pay-fine', authenticate, async (req, res, next) => {
  try {
    const memberId = Number(req.params.id);
    if (req.user!.role === 'MEMBER' && req.user!.sub !== memberId) {
      throw new ApiError(403, 'FORBIDDEN', 'Yalnız öz cəriményizi ödəyə bilərsiniz');
    }
    const { amount } = payFineSchema.parse(req.body);
    const member = await payFine(memberId, amount);
    const { passwordHash: _passwordHash, ...safeMember } = member;
    res.status(200).json(safeMember);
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
