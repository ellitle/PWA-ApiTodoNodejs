import { eq, and, sql } from 'drizzle-orm';
import { db } from '../db/connection';
import { account } from '../db/schema';
import { AccountResponse } from '../types/account.types';

export class AccountRepository {
  // Méthode pour trouver tous les comptes associés à un utilisateur donné. Elle renvoie un tableau d'objets AccountResponse contenant les informations des comptes trouvés.
  // Suite au infos recu en classe, nous auront uniquement 1 seul compte par utilisateur.
  async findByUserId(userId: string): Promise<AccountResponse[]> {
    return db.select().from(account).where(eq(account.userId, userId));
  }

  // Méthode pour ajouter des fonds à un compte spécifique. Elle vérifie si le compte appartient à l'utilisateur authentifié et met à jour le solde du compte en ajoutant le montant spécifié. Si le compte n'est pas trouvé ou si l'utilisateur n'est pas autorisé, elle renvoie null.
  async addFunds(userId: string, accountId: string, amount: string): Promise<AccountResponse | null> {
    return db.transaction(async (tx) => {
      const clientAccount = and(
        eq(account.id, accountId),
        eq(account.userId, userId)
      );
      const [result] = await tx.update(account)
      .set({
        balance: sql`${account.balance} + CAST(${amount} AS DECIMAL(15, 2))`,
      })
      .where(clientAccount);
      if (result.affectedRows === 0) {
        return null;
      }

      const [updatedAccount] = await tx.select().from(account).where(clientAccount).limit(1);
      if (!updatedAccount) {
        throw new Error('Impossible de récupérer le compte après le dépôt');
      }
      return updatedAccount;
    });
  }
}
