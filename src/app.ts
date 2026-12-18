import express, { Application, NextFunction, Request, Response } from 'express';
import cors from 'cors';
import router from './routes/index.js';
import globalErrorHandler from './middlewares/globalErrorHandler.js';
 const app:Application = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/v1',router);



app.get('/', (req:Request, res:Response) => {
  res.status(200).json({
    success: true,
    message: 'Express TypeScript API is running',
  });
});
app.use(globalErrorHandler);
export default app;