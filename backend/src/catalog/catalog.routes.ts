import { Router } from 'express';
import { z } from 'zod';
import { addOrIncrementBook, getBookDetail, searchBooks } from './catalog.service';
import { ApiError } from '../errors';
import { authenticate, requireRole } from '../auth/auth.middleware';

export const catalogRouter = Router();

const addBookSchema = z.object({
  title: z.string().min(1),
  author: z.string().min(1),
  isbn: z.string().min(1),
  inventoryNumbers: z.array(z.string().min(1)).min(1),
  description: z.string().optional(),
  coverUrl: z.union([z.string().url(), z.literal('')]).optional(),
});

/**
 * US-1: Kitab və nüsxələrini kataloqa əlavə etmək (yalnız kitabxanaçı).
 */
catalogRouter.post('/books', authenticate, requireRole('LIBRARIAN'), async (req, res, next) => {
  try {
    const input = addBookSchema.parse(req.body);
    const book = await addOrIncrementBook({ ...input, coverUrl: input.coverUrl || undefined });
    res.status(201).json(book);
  } catch (err) {
    next(toApiError(err));
  }
});

/**
 * US-2: Kataloqda başlığa və ya müəllifə görə axtarış (giriş etmiş istənilən istifadəçi).
 */
catalogRouter.get('/books', authenticate, async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const books = await searchBooks(q);
    res.status(200).json(books);
  } catch (err) {
    next(toApiError(err));
  }
});

/**
 * Kitabın detallı baxış səhifəsi üçün (giriş etmiş istənilən istifadəçi).
 */
catalogRouter.get('/books/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const book = await getBookDetail(id);
    res.status(200).json(book);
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
