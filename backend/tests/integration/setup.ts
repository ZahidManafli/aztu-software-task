import { prisma } from '../../src/db';

// İnteqrasiya testləri real MySQL bazası tələb edir (bax: docker-compose.yml).
// Sandbox/CI mühitində verilənlər bazası yoxdursa, testlər avtomatik keçilir (skip).
export const INTEGRATION_ENABLED = process.env.RUN_INTEGRATION_TESTS === '1';

export async function resetDatabase() {
  await prisma.loan.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.copy.deleteMany();
  await prisma.book.deleteMany();
  await prisma.member.deleteMany();
}
