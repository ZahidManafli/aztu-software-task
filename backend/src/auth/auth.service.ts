import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../db';
import { ApiError } from '../errors';

export type Role = 'LIBRARIAN' | 'MEMBER';

export interface TokenPayload {
  sub: number;
  role: Role;
  email: string;
  firstName: string;
  lastName: string;
}

const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-only-secret-change-me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '8h';
const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export function signToken(payload: TokenPayload): string {
  const options: jwt.SignOptions = { expiresIn: JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] };
  return jwt.sign(payload, JWT_SECRET, options);
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_SECRET) as unknown as TokenPayload;
}

const INVALID_CREDENTIALS = new ApiError(401, 'INVALID_CREDENTIALS', 'E-poçt və ya parol yanlışdır');

export async function loginLibrarian(email: string, password: string) {
  const librarian = await prisma.librarian.findUnique({ where: { email } });
  if (!librarian) throw INVALID_CREDENTIALS;
  const ok = await bcrypt.compare(password, librarian.passwordHash);
  if (!ok) throw INVALID_CREDENTIALS;

  const payload: TokenPayload = {
    sub: librarian.id,
    role: 'LIBRARIAN',
    email: librarian.email,
    firstName: librarian.firstName,
    lastName: librarian.lastName,
  };
  return { token: signToken(payload), user: payload };
}

export async function loginMember(email: string, password: string) {
  const member = await prisma.member.findUnique({ where: { email } });
  if (!member) throw INVALID_CREDENTIALS;
  const ok = await bcrypt.compare(password, member.passwordHash);
  if (!ok) throw INVALID_CREDENTIALS;

  const payload: TokenPayload = {
    sub: member.id,
    role: 'MEMBER',
    email: member.email,
    firstName: member.firstName,
    lastName: member.lastName,
  };
  return { token: signToken(payload), user: payload };
}
