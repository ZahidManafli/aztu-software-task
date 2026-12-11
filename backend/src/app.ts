import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { catalogRouter } from './catalog/catalog.routes';
import { membersRouter } from './members/members.routes';
import { loansRouter } from './loans/loans.routes';
import { reservationsRouter } from './reservations/reservations.routes';
import { bookRequestsRouter } from './requests/requests.routes';
import { authRouter } from './auth/auth.routes';
import { ApiError } from './errors';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const swaggerSpec = swaggerJsdoc({
    definition: {
      openapi: '3.0.0',
      info: { title: 'Kitabxana İdarəetmə Sistemi API', version: '1.0.0' },
    },
    apis: [],
  });
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  app.use(authRouter);
  app.use(catalogRouter);
  app.use(membersRouter);
  app.use(loansRouter);
  app.use(reservationsRouter);
  app.use(bookRequestsRouter);

  app.use((req, res) => {
    res.status(404).json({ code: 'NOT_FOUND', message: 'Marşrut tapılmadı' });
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ApiError) {
      res.status(err.status).json({ code: err.code, message: err.message });
      return;
    }
    console.error(err);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Daxili xəta baş verdi' });
  });

  return app;
}
