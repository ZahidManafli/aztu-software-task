# Kitabxana İdarəetmə Sistemi

Tam tələblər, biznes qaydaları (R1–R8), user story-lər, Given–When–Then ssenariləri (S1–S11), ADR-lər və C4
diaqramları üçün bax: [`docs/Kitabxana_Idareetme_Sistemi_v2.pdf`](docs/Kitabxana_Idareetme_Sistemi_v2.pdf).

## Stek

- **Backend:** Node.js 20 (TypeScript), Express, Prisma ORM, MySQL 8, Jest + Supertest
- **Frontend:** React 18, Vite, React Router, Axios

## İşə salmaq

```bash
docker compose up --build
```

- Backend API: http://localhost:8000 (sənədlər: http://localhost:8000/docs, sağlamlıq: `GET /health`)
- Frontend: http://localhost:5173

Lokal (Docker-siz) işə salmaq üçün hər qovluqda ayrı-ayrı:

```bash
cd backend && cp .env.example .env && npm install && npx prisma migrate dev && npm run dev
cd frontend && cp .env.example .env && npm install && npm run dev
```

## Testlər

```bash
cd backend && npm run test:unit          # DB tələb etmir (27 test)
cd backend && RUN_INTEGRATION_TESTS=1 npm run test:integration   # real MySQL tələb edir
cd frontend && npm test
```

## Modul strukturu

```
backend/src/
  catalog/        # US-1, US-2
  members/        # US-3, US-9
  loans/          # US-4, US-5, US-6 (R1, R2, R3, R4, R8)
  reservations/   # US-7, US-8 (R5, R6, R7)
frontend/src/
  pages/          # CatalogPage, MembersPage, LoansPage, ReservationsPage — hər biri yuxarıdakı user story-lərə uyğundur
```

## Biznes qaydalarının koda uyğunluğu

| Qayda | Həyata keçirildiyi yer |
|---|---|
| R1 (14 gün müddət) | `backend/src/loans/eligibility.ts` (`LOAN_PERIOD_DAYS`), `loans.service.ts#checkoutBook` |
| R2 (3 aktiv kitab limiti) | `eligibility.ts#canBorrow`, test: `tests/unit/eligibility.test.ts` (S1) |
| R3 (cərimə 0.50 AZN/gün, tavan 10 AZN) | `fine.ts#calculateFine`, test: `tests/unit/fine.test.ts` (S3, S4) |
| R4 (vaxtı keçmiş / 5+ AZN cərimə bloku) | `eligibility.ts#canBorrow`, test (S2, S5) |
| R5 (FIFO növbə) | `reservations/queue.ts#waitingQueue`, `nextWaiting` (S6) |
| R6 (48 saatlıq saxlama, növbəyə keçid) | `reservations.service.ts#promoteNextInQueueTx`, `sweepExpiredHolds` (S6, S7, S8) |
| R7 (bir aktiv rezerv, nüsxəsi olan rezerv edə bilməz) | `queue.ts#canReserve`, `reservations.service.ts#createReservation` |
| R8 (bir dəfə 7 gün uzatma) | `eligibility.ts#canExtend` (S10, S11) |
| S9 (paralel sorğular) | `loans.service.ts#checkoutBook` — MySQL `SELECT ... FOR UPDATE` ilə sətir kilidi, test: `tests/integration/library.integration.test.ts` |

Çətin hissənin bütün qaydaları saf (DB-dən asılı olmayan) funksiyalara çıxarılıb ki, `npm run test:unit` MySQL olmadan
işləsin və məntiqi tam yoxlasın. S9 kimi paralellik ssenariləri real MySQL tranzaksiyası tələb etdiyi üçün
`tests/integration/` altındadır və yalnız `RUN_INTEGRATION_TESTS=1` ilə (real baza qoşulu ikən) işləyir.
