import NotFoundError from '../errors/NotFoundError';
import { AccountRepository } from '../repositories/account.repository';
import { TransactionRepository } from '../repositories/transaction.repository';
import { UserRepository } from '../repositories/user.repository';
import { TransactionResponse } from '../types/transaction.types';

export class TransactionService {
  constructor(
    private readonly transactionRepository: Pick<TransactionRepository, 'getUserTransactions' | 'createTransaction'> = new TransactionRepository(),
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

  // Renvois de la transactions vers Mathis avec le transactionId et le status de la transaction. On peut utiliser node-cron pour ça. On peut créer un fichier cron.ts et l'importer ici pour l'exécuter au démarrage du serveur. On peut aussi utiliser un service comme Heroku Scheduler ou AWS Lambda pour exécuter le cron job à intervalle régulier.
  async confirmTransaction(transactionId: string, status: 'pending'): Promise<void> {


    // return this.transactionRepository.createTransaction({
    //   senderAccountId,
    //   receiverAccountId,
    //   amount: data.amount,
    // });
  }
  


  // Pour obtenir la liste des transactions entrantes et sortantes de l'utilisateur authentifié. Elle vérifie si l'utilisateur est authentifié et renvoie la liste des transactions.
  async getUserTransactions(userId: string): Promise<TransactionResponse[]> {
    return this.transactionRepository.getUserTransactions(userId);
  }
}
