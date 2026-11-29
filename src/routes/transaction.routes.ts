import { Router } from 'express';
import { TransactionController } from '../controllers/transaction.controller';

export const createTransactionRoutes = (): Router => {
  const transactionController = new TransactionController();
  const router = Router();

  router.get('/transactions/recipient', transactionController.findReceiver);
  router.get('/transactions', transactionController.getUserTransactions);
  router.post('/transactions', transactionController.createTransaction);
  return router;
};
