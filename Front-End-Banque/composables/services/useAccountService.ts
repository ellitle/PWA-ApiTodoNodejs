import { useCallback } from 'react';
import Account, { CreateAccount } from '../../types/Account';
import useFetch from './useFetch';

// Chercher avec l'AI ce qu'est que Omit et comment l'utiliser pour transformer le type AccountResponse en Account
// Il fait que le type AccountResponse est le même que le type Account sauf que la propriété balance est de type string ou number au lieu de number
// Il permet donc de transformer le type AccountResponse en Account en changeant le type de la propriété balance qu'il soit en string ou en  number à une valeur number
//
type AccountResponse = Omit<Account, 'balance'> & { balance: string | number };

const useAccountService = () => {
  const { GET, POST } = useFetch();

  const getAccounts = useCallback(async (): Promise<Account[]> => {
    const accounts = await GET<AccountResponse[]>('accounts');

    if (!accounts) {
      throw new Error('Impossible de récupérer les comptes');
    }

    return accounts.map(account => ({
      ...account,
      balance: Number(account.balance),
    }));
  }, [GET]);

  const postAccount = async (data: CreateAccount): Promise<Account> => {
    const account = await POST<CreateAccount, Account>('Account', data);

    if (!account) {
      throw new Error('Impossible de créer le compte');
    }

    return account;
  };

  const depositFunds = async (
    accountId: string,
    amount: string,
  ): Promise<Account> => {
    const account = await POST<{ amount: string }, AccountResponse>(
      `accounts/${encodeURIComponent(accountId)}/deposits`,
      { amount },
    );

    if (!account) {
      throw new Error('Compte introuvable');
    }

    return { ...account, balance: Number(account.balance) };
  };

  const transferFunds = async (
    email: string,
    amount: string,
  ): Promise<void> => {
    const transfer = await POST<
      { email: string; amount: string },
      { transactionId: string; status: string }
    >('transfer', { email, amount });
  
    if (!transfer?.transactionId) {
      throw new Error('Virement non confirmé.');
    }
  };
  return { getAccounts, postAccount, depositFunds, transferFunds };
};

export default useAccountService;
