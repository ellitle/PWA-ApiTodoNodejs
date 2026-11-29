import type { transaction } from '../db/schema';

export type TransactionResponse = typeof transaction.$inferSelect;

export type CreateTransactionRequest = {
  senderEmail: string;
  receiverEmail: string;
  amount: string;
};

export type TransferAccounts = {
  senderAccountId: string;
  receiverAccountId: string;
  amount: string;
};
