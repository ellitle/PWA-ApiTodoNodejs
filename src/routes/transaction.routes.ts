import { Router } from 'express';
import { TransactionController } from '../controllers/transaction.controller';
import { isHotel } from '../middleware/verification.middleware';

export const createTransactionRoutes = (): Router => {
  const transactionController = new TransactionController();
  const router = Router();

  router.get('/transactions/recipient', transactionController.findReceiver);
  router.get('/transactions/getTransactions', transactionController.getUserTransactions);
  router.post('/transactions/payment', isHotel, transactionController.createTransaction);
  return router;
};
  