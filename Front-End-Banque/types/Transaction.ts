import type User from './User';

type TransactionParticipant = Pick<User, 'firstName' | 'lastName'>;

interface Transaction {
  id: string;
  senderId: string;
  receiverId: string;
  sender?: TransactionParticipant;
  receiver?: TransactionParticipant;
  amount: number;
  date: string;
}

export default Transaction;
