import { Router } from 'express';
import { TransactionController } from '../controllers/transaction.controller';

export const createTransactionRoutes = (): Router => {
  const transactionController = new TransactionController();
  const router = Router();

  router.get('/transactions/recipient', transactionController.findReceiver);
  router.get('/transactions/getTransactions', transactionController.getUserTransactions);
  router.post('/transactions/payment', transactionController.createTransaction);
  return router;
};
