import NotFoundError from '../errors/NotFoundError';
import { AccountRepository } from '../repositories/account.repository';
import { TransactionRepository } from '../repositories/transaction.repository';
import { UserRepository } from '../repositories/user.repository';
import { TransactionResponse } from '../types/transaction.types';

export class TransactionService {
  constructor(
    private readonly transactionRepository: Pick<TransactionRepository, 'getUserTransactions' | 'createTransaction' | 'confirmTransaction' | 'getPendingTransactions'> = new TransactionRepository(),
    private readonly accountRepository: Pick<AccountRepository, 'findByUserId'> = new AccountRepository(),
    private readonly userRepository: Pick<UserRepository, 'findByEmail'> = new UserRepository(),
  ) {}

  // Cette méthode est privée car elle est utilisée uniquement à l'intérieur de la classe TransactionService pour obtenir l'identifiant d'un compte unique associé à un utilisateur donné. Elle vérifie si l'utilisateur a exactement un compte et renvoie son identifiant. Si aucun compte n'est trouvé ou si plusieurs comptes sont trouvés, elle lance une erreur appropriée.
  private async getSingleAccountId(userId: string): Promise<string> {
    const accounts = await this.accountRepository.findByUserId(userId);
    const [account] = accounts;
    if (!account) {
      throw new NotFoundError('Compte introuvable');
    }

    if (accounts.length > 1) {
      const message = 'Plusieurs comptes correspondent à ce courriel';
      throw Object.assign(new Error(message), { statusCode: 409 });
    }

    return account.id;
  }

  // Pour obtenir l'identifiant du compte qui envoi l'argent. Elle vérifie si l'utilisateur a un compte et renvoie son identifiant. Si aucun compte n'est trouvé elle lance une erreur appropriée.
  async findReceiverAccountId(email: string): Promise<string> {
    const receiver = await this.userRepository.findByEmail(email);
    if (!receiver) {
      throw new NotFoundError('Compte destinataire introuvable');
    }

    return this.getSingleAccountId(receiver.id);
  }

  // Pour obtenir l'identifiant du compte qui reçoit l'argent. Elle vérifie si l'utilisateur a un compte et renvoie son identifiant. Si aucun compte n'est trouvé elle lance une erreur appropriée.
  async findSenderAccountId(email: string): Promise<string> {
    const sender = await this.userRepository.findByEmail(email);
    if (!sender) {
      throw new NotFoundError('Compte émetteur introuvable');
    }
    return this.getSingleAccountId(sender.id);
  }

  async createTransaction(senderUserId: string, receiverEmail: string, amount: string): Promise<string> {
    const senderAccountId = await this.getSingleAccountId(senderUserId);
    const receiverAccountId = await this.findReceiverAccountId(receiverEmail);
    if (senderAccountId === receiverAccountId) {
      throw Object.assign(new Error('Les comptes doivent être différents'), { statusCode: 400 });
    }

    return this.transactionRepository.createTransaction({
      senderAccountId,
      receiverAccountId,
      amount,
    });
  }

  // Renvois de la transactions vers Mathis avec le transactionId et le status de la transaction. On peut utiliser node-cron pour ça. On peut créer un fichier cron.ts et l'importer ici pour l'exécuter au démarrage du serveur. 
  async confirmTransaction(transactionId: string, status: 'approved' | 'denied'): Promise<void> {
    const appId = process.env.Banque_App_ID;
    const clientId = process.env.Banque_Client_ID;

    const response = await fetch( 
      `https://api.mathismathis.world/api/transaction/${transactionId}/completed`,
      {
        method: 'POST',
        redirect: 'manual',
        headers: { 'Content-Type': 'application/json',
          'App-ID': appId,
          'Client-ID': clientId,
         },
        body: JSON.stringify({ status: status === 'approved' ? 'Approved' : 'Denied' }),
      },
    )

    const isCompleted = response.status === 200 ? 'approved - completed' : 'denied - completed';

    await this.transactionRepository.confirmTransaction(transactionId, isCompleted);

    if (response.status !== 200) {
      throw new Error(`Mathis a répondu HTTP ${response.status} ${response.statusText}`);
    }
  }

  // Pour traiter les transactions en attente. Elle récupère toutes les transactions en attente pour le compte destinataire (Mathis) et tente de les confirmer. Si une confirmation échoue, elle log l'erreur mais continue avec les autres transactions.
  async processPendingTransactions(): Promise<void> {
    const hotelEmail = process.env.Hotel_Email;
    const quadrivagoEmail = process.env.Quadrivago_Email;
    
    if (!hotelEmail) {
      throw new Error('Hotel_Email est manquant');
    }
    if (!quadrivagoEmail) {
      throw new Error('Quadrivago_Email est manquant');
    }

    const receiverId = await this.findReceiverAccountId(hotelEmail);

    const pendingTransactions = await this.transactionRepository.getPendingTransactions(receiverId);

    for (const { id } of pendingTransactions) {
      try {
        await this.confirmTransaction(id, 'approved');
      } catch (error) {
        console.error(`Échec de la confirmation de la transaction ${id}`, error);
      }
    }
  }
  
  // Pour obtenir la liste des transactions entrantes et sortantes de l'utilisateur authentifié. Elle vérifie si l'utilisateur est authentifié et renvoie la liste des transactions.
  async getUserTransactions(userId: string): Promise<TransactionResponse[]> {
    return this.transactionRepository.getUserTransactions(userId);
  }
}
