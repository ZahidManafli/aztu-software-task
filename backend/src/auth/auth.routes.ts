import { Router } from 'express';
import { z } from 'zod';
import { ApiError } from '../errors';
import { loginLibrarian, loginMember } from './auth.service';
import { authenticate } from './auth.middleware';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

/**
 * Kitabxanaçı girişi (ayrı panel).
 */
authRouter.post('/auth/librarian/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const result = await loginLibrarian(email, password);
    res.status(200).json(result);
  } catch (err) {
    next(toApiError(err));
  }
});

/**
 * Oxucu girişi (ayrı panel).
 */
authRouter.post('/auth/member/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const result = await loginMember(email, password);
    res.status(200).json(result);
  } catch (err) {
    next(toApiError(err));
  }
});

authRouter.get('/auth/me', authenticate, (req, res) => {
  res.status(200).json(req.user);
});

function toApiError(err: unknown): unknown {
  if (err instanceof z.ZodError) {
    return new ApiError(400, 'BAD_REQUEST', err.issues.map((i) => i.message).join(', '));
  }
  return err;
}
