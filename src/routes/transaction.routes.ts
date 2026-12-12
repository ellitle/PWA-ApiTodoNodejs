import { Router } from 'express';
import { TransactionController } from '../controllers/transaction.controller';
import { isValid } from '../middleware/verification.middleware';

export const createTransactionRoutes = (): Router => {
  const transactionController = new TransactionController();
  const router = Router();

  router.get('/transactions/recipient', transactionController.findReceiver);
  router.get('/transactions/getTransactions', transactionController.getUserTransactions);
  router.get('/transactions/getAllTransactions', transactionController.getAllTransactions);
  router.post('/transactions/payment', isValid, transactionController.createTransaction);
  router.post('/transfer', transactionController.transfer);
  return router;
};
