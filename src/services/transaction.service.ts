import NotFoundError from '../errors/NotFoundError';
import { AccountRepository } from '../repositories/account.repository';
import { TransactionRepository } from '../repositories/transaction.repository';
import { UserRepository } from '../repositories/user.repository';
import { CreateTransactionRequest, TransactionResponse } from '../types/transaction.types';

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

  // Cree la transaction entre deux comptes. Elle vérifie si l'utilisateur qui envoie l'argent est bien le propriétaire du compte émetteur et si les comptes sont différents. Si tout est correct, elle crée la transaction et renvoie les détails de la transaction.
  async createTransaction(userId: string, data: CreateTransactionRequest): Promise<TransactionResponse> {
    const sender = await this.userRepository.findByEmail(data.senderEmail);
    if (!sender || sender.id !== userId) {
      throw new NotFoundError('Compte émetteur introuvable');
    }

    const senderAccountId = await this.getSingleAccountId(sender.id);
    const receiverAccountId = await this.findReceiverAccountId(data.receiverEmail);
    if (senderAccountId === receiverAccountId) {
      throw Object.assign(new Error('Les comptes doivent être différents'), { statusCode: 400 });
    }

    return this.transactionRepository.createTransaction({
      senderAccountId,
      receiverAccountId,
      amount: data.amount,
    });
    
  }
  
  // Pour obtenir la liste des transactions entrantes et sortantes de l'utilisateur authentifié. Elle vérifie si l'utilisateur est authentifié et renvoie la liste des transactions.
  async getUserTransactions(userId: string): Promise<TransactionResponse[]> {
    return this.transactionRepository.getUserTransactions(userId);
  }
}
