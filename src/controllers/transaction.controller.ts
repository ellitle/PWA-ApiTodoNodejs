import { Request, Response, NextFunction } from 'express';
import { TransactionService } from '../services/transaction.service';
import jwt from 'jsonwebtoken';

const transactionService = new TransactionService();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class TransactionController {
    // Pour trouver le compte destinataire par email. Elle vérifie si l'email est valide et si un compte correspondant est trouvé. Si tout est correct, elle renvoie l'identifiant du compte.
    findReceiver = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            this.getAuthenticatedUserId(req);
            const { email } = req.query;

            if (typeof email !== 'string' || !emailPattern.test(email.trim())) {
                res.status(400).json({ error: 'Courriel invalide' });
                return;
            }

            const accountId = await transactionService.findReceiverAccountId(email.trim());
            res.status(200).json({ accountId });
        }
        catch (error) {
            next(error);
        }
    };

    // Pour lister les transactions entrantes et sortantes de l'utilisateur authentifié. Elle vérifie si l'utilisateur est authentifié et renvoie la liste des transactions.
    getUserTransactions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            // Ancienne source de l'identifiant : req.query.userId.
            const userId = this.getAuthenticatedUserId(req);
            const transactions = await transactionService.getUserTransactions(userId);
            res.status(200).json(transactions);
        } catch (error) {
            next(error);
        }
    };

    // Pour créer une transaction entre deux comptes. Elle vérifie si l'utilisateur qui envoie l'argent est bien le propriétaire du compte émetteur et si les comptes sont différents. Si tout est correct, elle crée la transaction et renvoie les détails de la transaction.
    createTransaction = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const userId = this.getAuthenticatedUserId(req);
            const { senderEmail, receiverEmail, amount } = req.body ?? {};

            if (
                typeof senderEmail !== 'string' || !emailPattern.test(senderEmail.trim()) ||
                typeof receiverEmail !== 'string' || !emailPattern.test(receiverEmail.trim())
            ) {
                res.status(400).json({ error: 'Courriel invalide' });
                return;
            }

            // Validation regex !/^(0|[1-9]\d{0,12})\.\d{2}$/ trouve avec l'AI afin d'assurer un montant positif sinon on pourrait voler de l'argent aux autres avec un virement negatif.
            if (typeof amount !== 'string' || !/^(0|[1-9]\d{0,12})\.\d{2}$/.test(amount) || amount === '0.00') {
                res.status(400).json({ error: 'Le montant doit être positif et comporter deux décimales' });
                return;
            }

            const transaction = await transactionService.createTransaction(userId, {
                senderEmail: senderEmail.trim(),
                receiverEmail: receiverEmail.trim(),
                amount,
            });
            res.status(201).json(transaction);
        } catch (error) {
            next(error);
        }
    };

    // Sortir de la méthode d'identification du user pour éviter la duplication de code dans chaque méthode du controller. On peut l'appeler dans chaque méthode pour obtenir l'identifiant de l'utilisateur authentifié.
    private getAuthenticatedUserId(req: Request): string {
        const secret = process.env.JWT_KEY;
        if (!secret) {
            throw new Error('Erreur avec le JWT');
        }

        try {
            const header = req.get('Authorization');
            if (!header?.startsWith('Bearer ')) {
                throw new jwt.JsonWebTokenError('Bearer token required');
            }

            const payload = jwt.verify(header.slice(7), secret, { algorithms: ['HS256'] });
            if (typeof payload === 'string' || typeof payload.userId !== 'string' || !payload.userId.trim() || typeof payload.exp !== 'number') {
                throw new jwt.JsonWebTokenError('Jeton invalide');
            }

            return payload.userId;
        } catch (error) {
            if (error instanceof jwt.JsonWebTokenError) {
                throw Object.assign(new Error('Jeton invalide'), { statusCode: 401 });
            }
            throw error;
        }
    }
}
