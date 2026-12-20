import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import { toNodeHandler } from 'better-auth/node';
import { auth } from './auth.js';
import router from './routes/index.js';
import globalErrorHandler from './middlewares/globalErrorHandler.js';
import { PaymentController } from './modules/payments/payment.controller.js';
import { paymentRouter } from './modules/payments/payment.routes.js';

const app: Application = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
  })
);

app.all('/api/auth/*splat', toNodeHandler(auth));

app.post(
  '/api/v1/payments/webhook',
  express.raw({ type: 'application/json' }),
  PaymentController.webhook
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api/v1/payments', paymentRouter);
app.use('/api/v1', router);

app.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Express TypeScript API is running',
  });
});

app.use(globalErrorHandler);

export default app;
