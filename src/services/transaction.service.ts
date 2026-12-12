import NotFoundError from '../errors/NotFoundError';
import { AccountRepository } from '../repositories/account.repository';
import { TransactionRepository } from '../repositories/transaction.repository';
import { UserRepository } from '../repositories/user.repository';
import { TransactionResponse, TransferAccounts } from '../types/transaction.types';

export class TransactionService {
  constructor(
    private readonly transactionRepository: Pick<TransactionRepository, 'getUserTransactions' | 'getAllTransactions' | 'createTransaction' | 'transfer' | 'confirmTransaction' | 'getPendingTransactions'> = new TransactionRepository(),
    private readonly accountRepository: Pick<AccountRepository, 'findByUserId'> = new AccountRepository(),
    private readonly userRepository: Pick<UserRepository, 'findByEmail' | 'findById'> = new UserRepository(),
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
    const accounts = await this.resolveTransferAccounts(senderUserId, receiverEmail);
    return this.transactionRepository.createTransaction({ ...accounts, amount });
  }

  async transfer(senderUserId: string, receiverEmail: string, amount: string): Promise<string> {
    const accounts = await this.resolveTransferAccounts(senderUserId, receiverEmail);
    return this.transactionRepository.transfer({ ...accounts, amount });
  }

  private async resolveTransferAccounts(
    senderUserId: string,
    receiverEmail: string,
  ): Promise<Omit<TransferAccounts, 'amount'>> {
    const senderAccountId = await this.getSingleAccountId(senderUserId);
    const receiverAccountId = await this.findReceiverAccountId(receiverEmail);
    if (senderAccountId === receiverAccountId) {
      throw Object.assign(new Error('Les comptes doivent être différents'), { statusCode: 400 });
    }

    return { senderAccountId, receiverAccountId };
  }

  // Envoie le statut de la transaction au destinataire.
  async confirmTransaction(transactionId: string, status: 'approved' | 'denied', baseUrl: string): Promise<void> {
    const url = `${baseUrl}/api/transaction/${transactionId}/completed`;
    const appId = process.env.Banque_App_ID;
    const clientId = process.env.Banque_Client_ID;

    const response = await fetch( 
      url,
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

    const completionStatus = response.status === 200 ? 'approved - completed' : 'canceled - completed';

    await this.transactionRepository.confirmTransaction(transactionId, completionStatus);

    if (response.status !== 200) {
      throw new Error(`Réponse HTTP ${response.status} ${response.statusText}`);
    }
  }

  // Traite les transactions en attente pour chaque destinataire.
  async processPendingTransactions(): Promise<void> {
    const receivers = [
      {
        userId: 'd39b45c8-d1dc-4beb-84b1-d022085c8205',
        baseUrl: 'https://api.mathismathis.world',
      },
      // {
      //   userId: '0a11f7ae-eada-4780-ae2f-bf586ff23fc0',
      //   baseUrl: 'https://emileleclerc.com',
      // },
      {
        userId: '0a11f7ae-eada-4780-ae2f-bf586ff23fc0',
        baseUrl: 'https://quadrivago.florient.dev',
      },
    ];

    for (const { userId, baseUrl } of receivers) {
      const receiverId = await this.getSingleAccountId(userId);
      const pendingTransactions = await this.transactionRepository.getPendingTransactions(receiverId);

      for (const { id } of pendingTransactions) {
        try {
          await this.confirmTransaction(id, 'approved', baseUrl);
        } catch (error) {
          console.error(`Échec de la confirmation de la transaction ${id}`, error);
        }
      }
    }

  }
  
  // Pour obtenir la liste des transactions entrantes et sortantes de l'utilisateur authentifié. Elle vérifie si l'utilisateur est authentifié et renvoie la liste des transactions.
  async getUserTransactions(userId: string): Promise<TransactionResponse[]> {
    return this.transactionRepository.getUserTransactions(userId);
  }

  async getAllTransactions(userId: string): Promise<TransactionResponse[]> {
    const user = await this.userRepository.findById(userId);
    if (user?.role !== 'admin') {
      throw Object.assign(new Error('Vous devez être admin pour avoir accès'), { statusCode: 403 });
    }

    return this.transactionRepository.getAllTransactions();
  }
}
