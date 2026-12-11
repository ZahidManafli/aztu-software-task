import { NextFunction, Request, Response } from 'express';
import { ApiError } from '../errors';
import { Role, TokenPayload, verifyToken } from './auth.service';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next(new ApiError(401, 'UNAUTHENTICATED', 'Giriş tələb olunur'));
    return;
  }
  try {
    req.user = verifyToken(header.slice('Bearer '.length));
    next();
  } catch {
    next(new ApiError(401, 'UNAUTHENTICATED', 'Token etibarsızdır və ya vaxtı keçib'));
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new ApiError(401, 'UNAUTHENTICATED', 'Giriş tələb olunur'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new ApiError(403, 'FORBIDDEN', 'Bu əməliyyat üçün icazəniz yoxdur'));
      return;
    }
    next();
  };
}
