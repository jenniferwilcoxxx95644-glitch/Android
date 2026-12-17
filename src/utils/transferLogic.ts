import type {
  Contact,
  PeerTransfer,
  TransferDirection,
  WalletTransferState,
} from '../types/transfer';

// Synchronized with firebase-blueprint.json entity constraints
export const BLUEPRINT_LIMITS = {
  UID_MAX_LENGTH: 128,
  UID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  NAME_MAX_LENGTH: 80,
  HANDLE_MAX_LENGTH: 50,
  NOTE_MAX_LENGTH: 140,
  FUNDING_SOURCE_MAX_LENGTH: 80,
  REFERENCE_CODE_PATTERN: /^AP-[0-9]{6}$/,
  MAX_TRANSFER_AMOUNT: 10000,
  MIN_TRANSFER_AMOUNT: 0.01,
  MAX_WALLET_BALANCE: 1000000,
} as const;

export function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(
  amount: number,
  options?: { signed?: boolean; direction?: TransferDirection }
): string {
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));

  if (options?.signed && options.direction) {
    return options.direction === 'received' ? `+${formatted}` : `-${formatted}`;
  }
  return formatted;
}

export function formatTransferDate(isoDate: string): string {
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

export function searchContacts(contacts: Contact[], query: string): Contact[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return contacts;

  return contacts.filter((contact) => {
    const haystack = `${contact.name} ${contact.handle} ${contact.email} ${contact.phone}`.toLowerCase();
    return haystack.includes(normalized);
  });
}

export function filterTransfers(
  transfers: PeerTransfer[],
  query: string,
  direction: TransferDirection | 'all' = 'all'
): PeerTransfer[] {
  const normalized = query.trim().toLowerCase();

  return transfers.filter((tx) => {
    if (direction !== 'all' && tx.direction !== direction) return false;
    if (!normalized) return true;
    const haystack = `${tx.contactName} ${tx.contactHandle} ${tx.note ?? ''} ${tx.referenceCode}`.toLowerCase();
    return haystack.includes(normalized);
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
  } else if (parsed <= 0 || roundCents(parsed) < BLUEPRINT_LIMITS.MIN_TRANSFER_AMOUNT) {
    errors.amount = 'Amount must be greater than $0.00.';
  } else if (parsed > BLUEPRINT_LIMITS.MAX_TRANSFER_AMOUNT) {
    errors.amount = 'Single transfer limit is $10,000.00.';
  } else if (roundCents(parsed) > roundCents(availableBalance)) {
    errors.amount = `Insufficient balance (${formatCurrency(availableBalance)} available).`;
  }

  if (draft.note.trim().length > BLUEPRINT_LIMITS.NOTE_MAX_LENGTH) {
    errors.note = `Note cannot exceed ${BLUEPRINT_LIMITS.NOTE_MAX_LENGTH} characters.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    parsedAmount: Number.isNaN(parsed) ? 0 : roundCents(parsed),
    errors,
  };
}

export function generateReferenceCode(): string {
  const suffix = String(Math.floor(100000 + Math.random() * 900000));
  return `AP-${suffix}`;
}

export function executeTransfer(
  state: WalletTransferState,
  params: {
    recipient: Contact;
    amount: number;
    note: string;
    fundingSource: string;
    nowIso?: string;
  }
): { nextState: WalletTransferState; createdTransfer: PeerTransfer } {
  const sendAmount = roundCents(params.amount);
  if (sendAmount <= 0 || sendAmount > BLUEPRINT_LIMITS.MAX_TRANSFER_AMOUNT) {
    throw new Error('Transfer amount is outside allowed bounds.');
  }
  if (sendAmount > roundCents(state.balance)) {
    throw new Error('Insufficient Android Pay balance.');
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const referenceCode = generateReferenceCode();
  const trimmedNote = params.note.trim().slice(0, BLUEPRINT_LIMITS.NOTE_MAX_LENGTH);

  const createdTransfer: PeerTransfer = {
    id: `p2p-${Date.now()}-${referenceCode.slice(3, 6)}`,
    referenceCode,
    contactId: params.recipient.id,
    contactName: params.recipient.name.slice(0, BLUEPRINT_LIMITS.NAME_MAX_LENGTH),
    contactHandle: params.recipient.handle.slice(0, BLUEPRINT_LIMITS.HANDLE_MAX_LENGTH),
    avatarUrl: params.recipient.avatarUrl,
    direction: 'sent',
    status: 'completed',
    amount: sendAmount,
    dateIso: nowIso,
    fundingSource: params.fundingSource.slice(0, BLUEPRINT_LIMITS.FUNDING_SOURCE_MAX_LENGTH),
    note: trimmedNote || undefined,
  };

  const updatedContacts = state.contacts.map((contact) =>
    contact.id === params.recipient.id
      ? {
          ...contact,
          lastSentIso: nowIso,
          transferCount: (contact.transferCount ?? 0) + 1,
        }
      : contact
  );

  const nextState: WalletTransferState = {
    ...state,
    balance: roundCents(state.balance - sendAmount),
    contacts: updatedContacts,
    transfers: [createdTransfer, ...state.transfers],
  };

  return { nextState, createdTransfer };
}
