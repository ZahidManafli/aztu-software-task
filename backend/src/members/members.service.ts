import { prisma } from '../db';
import { badRequest, conflict, notFound } from '../errors';
import { hashPassword } from '../auth/auth.service';

export interface RegisterMemberInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

// US-3: Ad, soyad və unikal e-poçt məcburidir. Eyni e-poçt təkrar qeydiyyatdan keçə bilməz (409).
// Kitabxanaçı oxucunu qeydiyyatdan keçirərkən giriş üçün ilkin parol da təyin edir.
export async function registerMember(input: RegisterMemberInput) {
  if (!input.firstName || !input.lastName || !input.email) {
    throw badRequest('Ad, soyad və e-poçt məcburidir');
  }
  if (!input.password || input.password.length < 6) {
    throw badRequest('Parol ən azı 6 simvol olmalıdır');
  }

  const existing = await prisma.member.findUnique({ where: { email: input.email } });
  if (existing) {
    throw conflict('EMAIL_ALREADY_REGISTERED', 'Bu e-poçt artıq qeydiyyatdan keçib');
  }

  const passwordHash = await hashPassword(input.password);

  return prisma.member.create({
    data: {
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      passwordHash,
    },
  });
}

export async function getMemberOrThrow(memberId: number) {
  const member = await prisma.member.findUnique({ where: { id: memberId } });
  if (!member) throw notFound('Oxucu');
  return member;
}

export async function listMembers() {
  return prisma.member.findMany({ orderBy: { lastName: 'asc' } });
}

export async function getMemberLoans(memberId: number) {
  await getMemberOrThrow(memberId);
  return prisma.loan.findMany({
    where: { memberId },
    include: { copy: { include: { book: true } } },
    orderBy: { loanedAt: 'desc' },
  });
}

export async function getMemberReservations(memberId: number) {
  await getMemberOrThrow(memberId);
  return prisma.reservation.findMany({
    where: { memberId },
    include: { book: true },
    orderBy: { createdAt: 'desc' },
  });
}
