// İnteqrasiya testləri: tələb olunur real MySQL (docker compose up -d mysql).
// İşə salmaq: RUN_INTEGRATION_TESTS=1 npm run test:integration
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db';
import { INTEGRATION_ENABLED, resetDatabase } from './setup';

const describeIfDb = INTEGRATION_ENABLED ? describe : describe.skip;

describeIfDb('Kitabxana API (inteqrasiya)', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  async function addBook(isbn: string, inventoryNumbers: string[]) {
    return request(app)
      .post('/books')
      .send({ title: 'Test kitabı', author: 'Test müəllif', isbn, inventoryNumbers });
  }

  async function registerMember(email: string) {
    return request(app).post('/members').send({ firstName: 'Ad', lastName: 'Soyad', email });
  }

  it('US-1: eyni ISBN üçün yeni kitab yaratmır, nüsxə sayını artırır', async () => {
    await addBook('ISBN-1', ['INV-1']);
    const res = await addBook('ISBN-1', ['INV-2']);
    expect(res.status).toBe(201);
    expect(res.body.copies).toHaveLength(2);
    const books = await prisma.book.findMany({ where: { isbn: 'ISBN-1' } });
    expect(books).toHaveLength(1);
  });

  it('US-2: axtarışda boş nüsxə sayı göstərilir, nəticə yoxdursa boş siyahı 200 ilə qayıdır', async () => {
    await addBook('ISBN-2', ['INV-3', 'INV-4']);
    const found = await request(app).get('/books').query({ q: 'Test' });
    expect(found.status).toBe(200);
    expect(found.body[0].availableCopies).toBe(2);

    const empty = await request(app).get('/books').query({ q: 'heç-nə-yoxdur' });
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual([]);
  });

  it('US-3: eyni e-poçt ilə təkrar qeydiyyat 409 qaytarır', async () => {
    await registerMember('reader@example.com');
    const res = await registerMember('reader@example.com');
    expect(res.status).toBe(409);
  });

  it('S1: oxucunun 3 aktiv kitabı varsa, 4-cü verilmə rədd olunur', async () => {
    const member = (await registerMember('s1@example.com')).body;
    await addBook('ISBN-S1-A', ['INV-S1-A']);
    await addBook('ISBN-S1-B', ['INV-S1-B']);
    await addBook('ISBN-S1-C', ['INV-S1-C']);
    await addBook('ISBN-S1-D', ['INV-S1-D']);
    const books = await prisma.book.findMany({ where: { isbn: { startsWith: 'ISBN-S1-' } } });

    for (const book of books.slice(0, 3)) {
      const res = await request(app).post('/loans').send({ memberId: member.id, bookId: book.id });
      expect(res.status).toBe(201);
    }

    const rejected = await request(app)
      .post('/loans')
      .send({ memberId: member.id, bookId: books[3].id });
    expect(rejected.status).toBe(409);
    expect(rejected.body.code).toBe('LOAN_LIMIT_REACHED');
  });

  it('S3/S4: gecikmə cəriməsi hesablanır və 10 AZN tavanı tətbiq olunur', async () => {
    const member = (await registerMember('s3@example.com')).body;
    const book = (await addBook('ISBN-S3', ['INV-S3'])).body;
    const loan = (
      await request(app).post('/loans').send({ memberId: member.id, bookId: book.id })
    ).body;

    // Süni şəkildə vaxtı 40 gün geriyə çəkirik ki, kitab artıq gecikmiş olsun.
    const pastDue = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000);
    await prisma.loan.update({ where: { id: loan.id }, data: { dueAt: pastDue } });

    const res = await request(app).post(`/loans/${loan.id}/return`);
    expect(res.status).toBe(200);
    expect(Number(res.body.fineAmount)).toBe(10);

    const updatedMember = await prisma.member.findUniqueOrThrow({ where: { id: member.id } });
    expect(updatedMember.fineBalance.toNumber()).toBe(10);
  });

  it('S5: ödənilməmiş cəriməsi 5 AZN olan oxucu yeni kitab götürə bilmir', async () => {
    const member = (await registerMember('s5@example.com')).body;
    await prisma.member.update({ where: { id: member.id }, data: { fineBalance: 5.0 } });
    const book = (await addBook('ISBN-S5', ['INV-S5'])).body;

    const res = await request(app).post('/loans').send({ memberId: member.id, bookId: book.id });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('FINE_THRESHOLD_EXCEEDED');
  });

  it('US-9: cərimə ödənildikdən sonra balans azalır və limit altına düşəndə yeni kitab götürülə bilər', async () => {
    const member = (await registerMember('pay@example.com')).body;
    await prisma.member.update({ where: { id: member.id }, data: { fineBalance: 6.0 } });

    const payRes = await request(app).post(`/members/${member.id}/pay-fine`).send({ amount: 2.0 });
    expect(payRes.status).toBe(200);
    expect(Number(payRes.body.fineBalance)).toBe(4.0);

    const book = (await addBook('ISBN-PAY', ['INV-PAY'])).body;
    const loanRes = await request(app).post('/loans').send({ memberId: member.id, bookId: book.id });
    expect(loanRes.status).toBe(201);
  });

  it('S6/S7/S8: rezerv növbəsi FIFO işləyir, saxlama bitəndə növbəti oxucuya keçir', async () => {
    const aynur = (await registerMember('aynur@example.com')).body;
    const resad = (await registerMember('resad@example.com')).body;
    const borrower = (await registerMember('borrower@example.com')).body;
    const book = (await addBook('ISBN-S6', ['INV-S6'])).body;

    const loan = (
      await request(app).post('/loans').send({ memberId: borrower.id, bookId: book.id })
    ).body;

    const reserveAynur = await request(app)
      .post('/reservations')
      .send({ memberId: aynur.id, bookId: book.id });
    expect(reserveAynur.status).toBe(201);
    expect(reserveAynur.body.queuePosition).toBe(1);

    const reserveResad = await request(app)
      .post('/reservations')
      .send({ memberId: resad.id, bookId: book.id });
    expect(reserveResad.body.queuePosition).toBe(2);

    // S6: nüsxə qaytarılır -> Aynura 48 saat saxlanılır
    const returnRes = await request(app).post(`/loans/${loan.id}/return`);
    expect(returnRes.status).toBe(200);

    const copyAfterReturn = await prisma.copy.findUniqueOrThrow({ where: { id: loan.copyId } });
    expect(copyAfterReturn.status).toBe('HELD');

    // S8: Rəşad (növbədə olmayan saxlama üçün) nüsxəni götürə bilmir
    const resadTries = await request(app)
      .post('/loans')
      .send({ memberId: resad.id, bookId: book.id });
    expect(resadTries.status).toBe(409);
    expect(resadTries.body.code).toBe('NO_AVAILABLE_COPY');

    // Aynur saxlanılan nüsxəni götürə bilir
    const aynurTakes = await request(app)
      .post('/loans')
      .send({ memberId: aynur.id, bookId: book.id });
    expect(aynurTakes.status).toBe(201);
  });

  it('S7: saxlama müddəti bitəndə nüsxə növbədəki növbəti oxucuya keçir', async () => {
    const aynur = (await registerMember('aynur2@example.com')).body;
    const resad = (await registerMember('resad2@example.com')).body;
    const borrower = (await registerMember('borrower2@example.com')).body;
    const book = (await addBook('ISBN-S7', ['INV-S7'])).body;

    const loan = (
      await request(app).post('/loans').send({ memberId: borrower.id, bookId: book.id })
    ).body;
    await request(app).post('/reservations').send({ memberId: aynur.id, bookId: book.id });
    await request(app).post('/reservations').send({ memberId: resad.id, bookId: book.id });
    await request(app).post(`/loans/${loan.id}/return`);

    const copy = await prisma.copy.findUniqueOrThrow({ where: { id: loan.copyId } });
    // Saxlama müddətini süni şəkildə bitirmiş kimi göstəririk.
    await prisma.copy.update({
      where: { id: copy.id },
      data: { holdExpiresAt: new Date(Date.now() - 60 * 60 * 1000) },
    });

    const sweep = await request(app).post('/reservations/sweep');
    expect(sweep.status).toBe(200);
    expect(sweep.body.processed).toBe(1);

    const resadReservation = await prisma.reservation.findFirstOrThrow({
      where: { memberId: resad.id, bookId: book.id },
    });
    expect(resadReservation.status).toBe('HELD');
  });

  it('S9: eyni anda iki sorğudan yalnız biri son nüsxəni götürə bilir', async () => {
    const memberA = (await registerMember('race-a@example.com')).body;
    const memberB = (await registerMember('race-b@example.com')).body;
    const book = (await addBook('ISBN-S9', ['INV-S9'])).body;

    const [resA, resB] = await Promise.all([
      request(app).post('/loans').send({ memberId: memberA.id, bookId: book.id }),
      request(app).post('/loans').send({ memberId: memberB.id, bookId: book.id }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);
  });

  it('R8: rezerv növbəsi olan kitab uzadıla bilmir (S10), ikinci uzatma rədd olunur (S11)', async () => {
    const borrower = (await registerMember('extend@example.com')).body;
    const waiter = (await registerMember('waiter@example.com')).body;
    const book = (await addBook('ISBN-S10', ['INV-S10'])).body;
    const loan = (
      await request(app).post('/loans').send({ memberId: borrower.id, bookId: book.id })
    ).body;

    await request(app).post('/reservations').send({ memberId: waiter.id, bookId: book.id });
    const blocked = await request(app).post(`/loans/${loan.id}/extend`);
    expect(blocked.status).toBe(409);
    expect(blocked.body.code).toBe('RESERVATION_QUEUE_EXISTS');

    // S11: növbə olmadan ikinci kitab üçün bir dəfə uzatma OK, ikincisi rədd olunur.
    const book2 = (await addBook('ISBN-S11', ['INV-S11'])).body;
    const loan2 = (
      await request(app).post('/loans').send({ memberId: borrower.id, bookId: book2.id })
    ).body;
    const firstExtend = await request(app).post(`/loans/${loan2.id}/extend`);
    expect(firstExtend.status).toBe(200);
    const secondExtend = await request(app).post(`/loans/${loan2.id}/extend`);
    expect(secondExtend.status).toBe(409);
    expect(secondExtend.body.code).toBe('ALREADY_EXTENDED');
  });
});
