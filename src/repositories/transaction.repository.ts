import { randomUUID } from 'node:crypto';
import { and, eq, or, sql, getTableColumns } from 'drizzle-orm';
import { alias } from 'drizzle-orm/mysql-core';
import { db } from '../db/connection';
import { account, transaction, users } from '../db/schema';
import { TransactionResponse, TransferAccounts } from '../types/transaction.types';

const maxAccountBalance = '100000000.00'; // 100 millions because why not (I like money) aussi la DB est en DECIMAL(15, 2)
const senderAccount = alias(account, 'sender_account');
const receiverAccount = alias(account, 'receiver_account');

export class TransactionRepository {
  // Pour les besoins de la cause et une grande volonte de someil aujourd'hui, j'ai fait le joins sql avec l'AI ici :
  // https://chatgpt.com/s/cx_6b1a2a46d8ac81919279a3568a721ba4
  async getUserTransactions(userId: string): Promise<TransactionResponse[]> {
    return this.selectTransactions().where(
      or(eq(senderAccount.userId, userId), eq(receiverAccount.userId, userId)),
    );
  }

  async getAllTransactions(): Promise<TransactionResponse[]> {
    return this.selectTransactions();
  }

  private selectTransactions() {
    const sender = alias(users, 'sender_user');
    const receiver = alias(users, 'receiver_user');
  
    return db
      .select({
        ...getTableColumns(transaction),
        sender: { firstName: sender.firstName, lastName: sender.lastName },
        receiver: { firstName: receiver.firstName, lastName: receiver.lastName },
      })
      .from(transaction)
      .innerJoin(senderAccount, eq(transaction.senderId, senderAccount.id))
      .innerJoin(receiverAccount, eq(transaction.receiverId, receiverAccount.id))
      .innerJoin(sender, eq(senderAccount.userId, sender.id))
      .innerJoin(receiver, eq(receiverAccount.userId, receiver.id));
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

  async transfer({ senderAccountId, receiverAccountId, amount }: TransferAccounts): Promise<string> {
    const transactionId = randomUUID();
    const transferAmount = sql`CAST(${amount} AS DECIMAL(15, 2))`;

    return db.transaction(async (tx) => {
      const [debit] = await tx.update(account)
        .set({ balance: sql`${account.balance} - ${transferAmount}` })
        .where(and(
          eq(account.id, senderAccountId),
          sql`${account.balance} >= ${transferAmount}`,
        ));
      if (debit.affectedRows === 0) {
        throw Object.assign(new Error('Vous êtes trop pauvre'), { statusCode: 409 });
      }

      const [credit] = await tx.update(account)
        .set({ balance: sql`${account.balance} + ${transferAmount}` })
        .where(and(
          eq(account.id, receiverAccountId),
          sql`${account.balance} + ${transferAmount} <= CAST(${maxAccountBalance} AS DECIMAL(15, 2))`,
        ));
      if (credit.affectedRows === 0) {
        throw Object.assign(new Error('Erreur avec le destinataire'), { statusCode: 409 });
      }

      await tx.insert(transaction).values({
        id: transactionId,
        senderId: senderAccountId,
        receiverId: receiverAccountId,
        amount,
        status: 'completed',
      });

      return transactionId;
    });
  }

  // Shoutout Quentin pour les transaction SQL avec Drizzle ORM. La méthode confirmTransaction confirme une transaction en attente. Elle met à jour le statut de la transaction dans la base de données si la transaction est approuvée et met également à jour les soldes des comptes émetteur et destinataire.
  async confirmTransaction(transactionId: string, status: 'approved - completed' | 'denied - completed' | 'canceled - completed' ): Promise<void> {
    await db.transaction(async (tx) => {
      const [payment] = await tx.select({
        senderId: transaction.senderId,
        receiverId: transaction.receiverId,
        amount: transaction.amount,
      })
        .from(transaction)
        .where(and(
          eq(transaction.id, transactionId),
          eq(transaction.status, 'pending'),
        ))
        .for('update');
  
      if (!payment) {
        throw new Error('Transaction introuvable ou déjà traitée');
      }
  
      if (status === 'approved - completed') {
        const amount = sql`CAST(${payment.amount} AS DECIMAL(15, 2))`;
  
        await tx.update(account)
          .set({ balance: sql`${account.balance} - ${amount}` })
          .where(eq(account.id, payment.senderId));
  
        await tx.update(account)
          .set({ balance: sql`${account.balance} + ${amount}` })
          .where(eq(account.id, payment.receiverId));
      }
  
      await tx.update(transaction)
        .set({ status })
        .where(eq(transaction.id, transactionId));
    });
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
