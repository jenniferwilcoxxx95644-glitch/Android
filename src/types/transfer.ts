export type TransferDirection = 'sent' | 'received';

export type TransferStatus = 'completed' | 'pending';

export interface Contact {
  id: string;
  name: string;
  nameLower?: string;
  handle: string;
  phone: string;
  email: string;
  avatarUrl?: string;
  initials: string;
  accentTone: string;
  lastSentIso?: string;
  isFavorite?: boolean;
  transferCount?: number;
}

export interface PeerTransfer {
  id: string;
  referenceCode: string;
  contactId: string;
  contactName: string;
  contactHandle: string;
  avatarUrl?: string;
  direction: TransferDirection;
  status: TransferStatus;
  amount: number;
  dateIso: string;
  fundingSource: string;
  note?: string;
}

export interface WalletTransferState {
  balance: number;
  accountHolder: string;
  accountHandle: string;
  cardLast4: string;
  contacts: Contact[];
  transfers: PeerTransfer[];
}

export type AppView = 'transfer' | 'activity' | 'contacts';
