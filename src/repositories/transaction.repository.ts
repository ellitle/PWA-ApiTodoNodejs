import { randomUUID } from 'node:crypto';
import { and, eq, inArray, or, sql } from 'drizzle-orm';
import { db } from '../db/connection';
import { account, transaction } from '../db/schema';
import { TransactionResponse, TransferAccounts } from '../types/transaction.types';

const maxAccountBalance = '100000000.00'; // 100 millions because why not (I like money) aussi la DB est en DECIMAL(15, 2)

export class TransactionRepository {
  async getUserTransactions(userId: string): Promise<TransactionResponse[]> {
    const accountIds = db.select({ id: account.id }).from(account).where(eq(account.userId, userId));

    return db.select().from(transaction).where(or(
      inArray(transaction.senderId, accountIds),
      inArray(transaction.receiverId, accountIds),
    ));
  }

  async createTransaction({ senderAccountId, receiverAccountId, amount }: TransferAccounts): Promise<string> {
    const transactionId = randomUUID();
    // conversion du string vers decimal pour la requête SQL
    const transferAmount = sql`CAST(${amount} AS DECIMAL(15, 2))`;

    return db.transaction(async (tx) => {
      const [sender] = await tx.select({ id: account.id }).from(account)
        .where(and(
          eq(account.id, senderAccountId),
          sql`${account.balance} >= ${transferAmount}`,
        ));
      if (!sender) {
        throw Object.assign(new Error('Solde insuffisant'), { statusCode: 409 });
      }

      const [receiver] = await tx.select({ id: account.id }).from(account)
        .where(and(
          eq(account.id, receiverAccountId),
          sql`${account.balance} + ${transferAmount} <= CAST(${maxAccountBalance} AS DECIMAL(15, 2))`,
        ));
      if (!receiver) {
        throw Object.assign(new Error('Limite du solde destinataire dépassée'), { statusCode: 409 });
      }

      await tx.insert(transaction).values({
        id: transactionId,
        senderId: senderAccountId,
        receiverId: receiverAccountId,
        amount,
        status: 'pending',
      });

      return transactionId;
    });
  }

  async confirmTransaction(transactionId: string, status: 'approved - completed' | 'denied - completed' | 'canceled - completed' ): Promise<void> {
    const [result] = await db.update(transaction)
      .set({ status })
      .where(eq(transaction.id, transactionId));
    if (result.affectedRows === 0) {
      throw new Error('Impossible de mettre à jour la transaction');
    }
  }

  // Pour obtenir la liste des transactions en attente pour un compte donné.
  async getPendingTransactions(receiverId: string): Promise<{ id: string }[]> {
    return db.select({ id: transaction.id })
    .from(transaction)
    .where(and(
      eq(transaction.receiverId, receiverId),
      eq(transaction.status, 'pending'),
    ));
  }
}
