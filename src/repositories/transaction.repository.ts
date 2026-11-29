import { randomUUID } from 'node:crypto';
import { and, eq, inArray, or, sql } from 'drizzle-orm';
import { db } from '../db/connection';
import { account, transaction } from '../db/schema';
import NotFoundError from '../errors/NotFoundError';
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

  async createTransaction({ senderAccountId, receiverAccountId, amount }: TransferAccounts): Promise<TransactionResponse> {
    const id = randomUUID();
    // conversion du string vers decimal pour la requête SQL
    const transferAmount = sql`CAST(${amount} AS DECIMAL(15, 2))`;

    return db.transaction(async (tx) => {
      // Verrouiller les comptes dans le même ordre pour les virements en sens opposés.
      for (const accountId of [senderAccountId, receiverAccountId].sort()) {
        const [lockedAccount] = await tx.select({ id: account.id })
          .from(account)
          .where(eq(account.id, accountId))
          .for('update');
        if (!lockedAccount) {
          throw new NotFoundError('Compte introuvable');
        }
      }

      const [debit] = await tx.update(account)
        .set({ balance: sql`${account.balance} - ${transferAmount}` })
        .where(and(
          eq(account.id, senderAccountId),
          sql`${account.balance} >= ${transferAmount}`,
        ));
      if (debit.affectedRows === 0) {
        throw Object.assign(new Error('Solde insuffisant'), { statusCode: 409 });
      }

      const [credit] = await tx.update(account)
        .set({ balance: sql`${account.balance} + ${transferAmount}` })
        .where(and(
          eq(account.id, receiverAccountId),
          sql`${account.balance} + ${transferAmount} <= CAST(${maxAccountBalance} AS DECIMAL(15, 2))`,
        ));
      if (credit.affectedRows === 0) {
        throw Object.assign(new Error('Limite du solde destinataire dépassée'), { statusCode: 409 });
      }

      await tx.insert(transaction).values({
        id,
        senderId: senderAccountId,
        receiverId: receiverAccountId,
        amount,
        transactionState: 'completed',
      });

      const [createdTransaction] = await tx.select().from(transaction).where(eq(transaction.id, id)).limit(1);
      if (!createdTransaction) {
        throw new Error('Impossible de récupérer le virement après sa création');
      }
      return createdTransaction;
    });
  }
}
