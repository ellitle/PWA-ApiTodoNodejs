import Transaction from "./Transaction";

interface Account {
  id: string;
  userId: string;
  number?: string;
  balance: number;
  transactions?: Transaction[];
}

export interface CreateAccount {
  number: string;
}

export default Account;
