import { useCallback } from 'react';
import Transaction from '../../types/Transaction';
import useFetch from './useFetch';
  
type TransactionResponse = Omit<Transaction, 'amount'> & { amount: string | number };

const useTransactionService = () => {
  const { GET } = useFetch();

  const getTransactions = useCallback(
    async (all = false): Promise<Transaction[]> => {
      const route = all
        ? 'transactions/getAllTransactions'
        : 'transactions/getTransactions';
      const transactions = await GET<TransactionResponse[]>(route);

      if (!transactions) {
        throw new Error('Impossible de récupérer les transactions');
      }

      return transactions.map(transaction => ({
        ...transaction,
        amount: Number(transaction.amount),
      }));
    },
    [GET],
  );

  return { getTransactions };
};

export default useTransactionService;
