import type {
  Contact,
  Transaction,
  TransactionFilters,
  WalletState,
} from '../types/wallet';

const DAY_MS = 24 * 60 * 60 * 1000;

export function formatCurrency(amount: number, options?: { signed?: boolean; direction?: Transaction['direction'] }): string {
  const absFormatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));

  if (options?.signed && options.direction) {
    return options.direction === 'deposit' ? `+${absFormatted}` : `-${absFormatted}`;
  }
  return absFormatted;
}

export function formatTransactionDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function filterTransactions(
  transactions: Transaction[],
  filters: TransactionFilters,
  referenceNowIso = '2026-12-16T23:59:59Z'
): Transaction[] {
  const query = filters.search.trim().toLowerCase();
  const refNow = new Date(referenceNowIso).getTime();

  return transactions.filter((tx) => {
    if (filters.category !== 'All' && tx.category !== filters.category) {
      return false;
    }

    if (filters.direction !== 'all' && tx.direction !== filters.direction) {
      return false;
    }

    if (filters.status !== 'all' && tx.status !== filters.status) {
      return false;
    }

    if (query) {
      const haystacks = [
        tx.counterparty,
        tx.category,
        tx.note ?? '',
        tx.handle ?? '',
        tx.referenceCode,
        tx.paymentMethod,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystacks.includes(query)) {
        return false;
      }
    }

    const txTime = new Date(tx.dateIso).getTime();
    if (Number.isNaN(txTime)) return false;

    if (filters.datePreset === '7d') {
      if (refNow - txTime > 7 * DAY_MS) return false;
    } else if (filters.datePreset === '30d') {
      if (refNow - txTime > 30 * DAY_MS) return false;
    } else if (filters.datePreset === '90d') {
      if (refNow - txTime > 90 * DAY_MS) return false;
    } else if (filters.datePreset === 'custom') {
      if (filters.customStartDate) {
        const startMs = new Date(`${filters.customStartDate}T00:00:00Z`).getTime();
        if (!Number.isNaN(startMs) && txTime < startMs) return false;
      }
      if (filters.customEndDate) {
        const endMs = new Date(`${filters.customEndDate}T23:59:59Z`).getTime();
        if (!Number.isNaN(endMs) && txTime > endMs) return false;
      }
    }

    return true;
  });
}

export interface TransactionSummary {
  totalDeposits: number;
  totalPayments: number;
  netFlow: number;
  count: number;
  completedCount: number;
  pendingCount: number;
}

export function calculateTransactionSummary(transactions: Transaction[]): TransactionSummary {
  let totalDeposits = 0;
  let totalPayments = 0;
  let completedCount = 0;
  let pendingCount = 0;

  for (const tx of transactions) {
    if (tx.status === 'completed') completedCount += 1;
    if (tx.status === 'pending') pendingCount += 1;
    if (tx.status === 'failed') continue;

    if (tx.direction === 'deposit') {
      totalDeposits += tx.amount;
    } else {
      totalPayments += tx.amount;
    }
  }

  return {
    totalDeposits: roundCents(totalDeposits),
    totalPayments: roundCents(totalPayments),
    netFlow: roundCents(totalDeposits - totalPayments),
    count: transactions.length,
    completedCount,
    pendingCount,
  };
}

export function searchContacts(contacts: Contact[], query: string): Contact[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return contacts;

  return contacts.filter((contact) => {
    const searchable = `${contact.name} ${contact.handle} ${contact.email} ${contact.phone}`.toLowerCase();
    return searchable.includes(normalized);
  });
}

export interface TransferValidationResult {
  valid: boolean;
  parsedAmount: number;
  errors: {
    recipient?: string;
    amount?: string;
    note?: string;
  };
}

export function validateTransfer(
  draft: { recipient: Contact | null; amountInput: string; note: string },
  availableBalance: number
): TransferValidationResult {
  const errors: TransferValidationResult['errors'] = {};

  if (!draft.recipient) {
    errors.recipient = 'Select a contact to send money to.';
  }

  const cleanedAmount = draft.amountInput.replace(/[,$\s]/g, '');
  const parsed = Number(cleanedAmount);

  if (!cleanedAmount || Number.isNaN(parsed) || !Number.isFinite(parsed)) {
    errors.amount = 'Enter a valid dollar amount.';
  } else if (parsed <= 0) {
    errors.amount = 'Amount must be greater than $0.00.';
  } else if (parsed > 10000) {
    errors.amount = 'Single transfer limit is $10,000.00.';
  } else if (roundCents(parsed) > roundCents(availableBalance)) {
    errors.amount = `Insufficient balance (${formatCurrency(availableBalance)} available).`;
  }

  if (draft.note.trim().length > 140) {
    errors.note = 'Note cannot exceed 140 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    parsedAmount: Number.isNaN(parsed) ? 0 : roundCents(parsed),
    errors,
  };
}

export function executeTransfer(
  state: WalletState,
  params: {
    recipient: Contact;
    amount: number;
    note: string;
    fundingSource: string;
    nowIso?: string;
  }
): { nextState: WalletState; createdTransaction: Transaction } {
  const sendAmount = roundCents(params.amount);
  if (sendAmount <= 0) {
    throw new Error('Transfer amount must be positive.');
  }
  if (sendAmount > roundCents(state.balance)) {
    throw new Error('Insufficient Android Pay balance.');
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const suffix = String(Math.floor(100000 + Math.random() * 900000));
  const createdTransaction: Transaction = {
    id: `tx-${Date.now()}-${suffix.slice(0, 3)}`,
    referenceCode: `AP-${suffix}`,
    counterparty: params.recipient.name,
    handle: params.recipient.handle,
    direction: 'transfer',
    category: 'Transfers',
    status: 'completed',
    amount: sendAmount,
    dateIso: nowIso,
    paymentMethod: params.fundingSource,
    note: params.note.trim() || undefined,
    avatarUrl: params.recipient.avatarUrl,
  };

  const updatedContacts = state.contacts.map((c) =>
    c.id === params.recipient.id ? { ...c, lastSentIso: nowIso } : c
  );

  const nextState: WalletState = {
    ...state,
    balance: roundCents(state.balance - sendAmount),
    transactions: [createdTransaction, ...state.transactions],
    contacts: updatedContacts,
  };

  return { nextState, createdTransaction };
}

export function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
