import type { transaction } from '../db/schema';
import type { LoginUserRequest } from './user.types';

export type CreateTransactionRequest = LoginUserRequest & {
  amount: string;
};

export type TransferAccounts = {
  senderAccountId: string;
  receiverAccountId: string;
  amount: string;
};

export type ConfirmTransactionRequest = {
  transactionId: string;
};

export type ConfirmTransactionResponse = {
  transactionId: string;
  status: 'success' | 'denied' | 'canceled';
};

type TransactionParticipant = {
  firstName: string;
  lastName: string;
};

export type TransactionResponse = typeof transaction.$inferSelect & {
  sender: TransactionParticipant;
  receiver: TransactionParticipant;
};