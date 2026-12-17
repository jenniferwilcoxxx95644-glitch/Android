export type TransactionDirection = 'payment' | 'deposit' | 'transfer';

export type TransactionStatus = 'completed' | 'pending' | 'failed';

export type TransactionCategory =
  | 'Transfers'
  | 'Dining'
  | 'Groceries'
  | 'Utilities'
  | 'Deposits'
  | 'Travel'
  | 'Subscriptions';

export type DateRangePreset = 'all' | '7d' | '30d' | '90d' | 'custom';

export interface Transaction {
  id: string;
  referenceCode: string;
  counterparty: string;
  handle?: string;
  direction: TransactionDirection;
  category: TransactionCategory;
  status: TransactionStatus;
  amount: number; // positive value in USD
  dateIso: string; // ISO-8601 timestamp
  paymentMethod: string;
  note?: string;
  location?: string;
  avatarUrl?: string;
}

export interface Contact {
  id: string;
  name: string;
  handle: string;
  phone: string;
  email: string;
  avatarUrl?: string;
  initials: string;
  accentTone: string;
  lastSentIso?: string;
  isFavorite?: boolean;
}

export interface TransactionFilters {
  search: string;
  category: TransactionCategory | 'All';
  direction: TransactionDirection | 'all';
  status: TransactionStatus | 'all';
  datePreset: DateRangePreset;
  customStartDate: string; // YYYY-MM-DD
  customEndDate: string; // YYYY-MM-DD
}

export interface WalletState {
  balance: number;
  pendingBalance: number;
  cardLast4: string;
  accountHolder: string;
  accountHandle: string;
  monthlyLimit: number;
  transactions: Transaction[];
  contacts: Contact[];
}

export type AppView = 'history' | 'transfer' | 'contacts';
