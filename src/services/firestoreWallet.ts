import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  where,
  writeBatch,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { SEED_CONTACTS, SEED_TRANSFERS } from '../data/seedTransferData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { Contact, PeerTransfer, TransferDirection } from '../types/transfer';
import {
  BLUEPRINT_LIMITS,
  generateReferenceCode,
  roundCents,
} from '../utils/transferLogic';

export const QUICK_RECIPIENTS_LIMIT = 4;
export const CONTACTS_PAGE_SIZE = 6;
export const TRANSFERS_PAGE_SIZE = 4;

export interface WalletSummary {
  uid: string;
  balance: number;
  accountHolder: string;
  accountHandle: string;
  cardLast4: string;
  seeded: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  nextCursor: QueryDocumentSnapshot | null;
  hasMore: boolean;
}

function buildUserHandle(user: User): string {
  const base = (user.displayName || user.email?.split('@')[0] || 'member')
    .toLowerCase()
    .replace(/[^a-z0-9.]/g, '')
    .slice(0, 24);
  return `$${base || 'member'}`.slice(0, BLUEPRINT_LIMITS.HANDLE_MAX_LENGTH);
}

function buildSeedBatchOps(user: User) {
  const displayName = (user.displayName || 'Jennifer Wilcox').slice(
    0,
    BLUEPRINT_LIMITS.NAME_MAX_LENGTH
  );
  const handle = buildUserHandle(user);

  const transferCountByContact = new Map<string, number>();
  for (const tx of SEED_TRANSFERS) {
    transferCountByContact.set(
      tx.contactId,
      (transferCountByContact.get(tx.contactId) ?? 0) + 1
    );
  }

  return {
    walletData: {
      uid: user.uid,
      balance: 4285.5,
      accountHolder: displayName,
      accountHandle: handle,
      cardLast4: '4821',
      seeded: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    contacts: SEED_CONTACTS.map((c) => {
      const payload: Record<string, unknown> = {
        ownerId: user.uid,
        name: c.name.slice(0, BLUEPRINT_LIMITS.NAME_MAX_LENGTH),
        nameLower: c.name.toLowerCase().slice(0, BLUEPRINT_LIMITS.NAME_MAX_LENGTH),
        handle: c.handle.slice(0, BLUEPRINT_LIMITS.HANDLE_MAX_LENGTH),
        phone: c.phone.slice(0, 30),
        email: c.email.slice(0, 120),
        initials: c.initials.slice(0, 4),
        accentTone: c.accentTone.slice(0, 60),
        isFavorite: Boolean(c.isFavorite),
        transferCount: transferCountByContact.get(c.id) ?? 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (c.avatarUrl) payload.avatarUrl = c.avatarUrl.slice(0, 300);
      if (c.lastSentIso) payload.lastSentIso = c.lastSentIso.slice(0, 40);
      return { id: c.id, payload };
    }),
    transfers: SEED_TRANSFERS.map((tx) => {
      const payload: Record<string, unknown> = {
        ownerId: user.uid,
        referenceCode: tx.referenceCode,
        contactId: tx.contactId,
        contactName: tx.contactName.slice(0, BLUEPRINT_LIMITS.NAME_MAX_LENGTH),
        contactHandle: tx.contactHandle.slice(0, BLUEPRINT_LIMITS.HANDLE_MAX_LENGTH),
        direction: tx.direction,
        status: tx.status,
        amount: roundCents(tx.amount),
        dateIso: tx.dateIso,
        fundingSource: tx.fundingSource.slice(
          0,
          BLUEPRINT_LIMITS.FUNDING_SOURCE_MAX_LENGTH
        ),
        createdAt: serverTimestamp(),
      };
      if (tx.avatarUrl) payload.avatarUrl = tx.avatarUrl.slice(0, 300);
      if (tx.note) payload.note = tx.note.slice(0, BLUEPRINT_LIMITS.NOTE_MAX_LENGTH);
      return { id: tx.id, payload };
    }),
  };
}

function mapDocToContact(snap: QueryDocumentSnapshot): Contact {
  const d = snap.data();
  return {
    id: snap.id,
    name: String(d.name ?? ''),
    nameLower: d.nameLower ? String(d.nameLower) : undefined,
    handle: String(d.handle ?? ''),
    phone: String(d.phone ?? ''),
    email: String(d.email ?? ''),
    avatarUrl: d.avatarUrl ? String(d.avatarUrl) : undefined,
    initials: String(d.initials ?? ''),
    accentTone: String(d.accentTone ?? 'bg-slate-800 text-white'),
    lastSentIso: d.lastSentIso ? String(d.lastSentIso) : undefined,
    isFavorite: Boolean(d.isFavorite),
    transferCount: typeof d.transferCount === 'number' ? d.transferCount : 0,
  };
}

function mapDocToTransfer(snap: QueryDocumentSnapshot): PeerTransfer {
  const d = snap.data();
  return {
    id: snap.id,
    referenceCode: String(d.referenceCode ?? ''),
    contactId: String(d.contactId ?? ''),
    contactName: String(d.contactName ?? ''),
    contactHandle: String(d.contactHandle ?? ''),
    avatarUrl: d.avatarUrl ? String(d.avatarUrl) : undefined,
    direction: d.direction === 'received' ? 'received' : 'sent',
    status: d.status === 'pending' ? 'pending' : 'completed',
    amount: Number(d.amount ?? 0),
    dateIso: String(d.dateIso ?? ''),
    fundingSource: String(d.fundingSource ?? 'Android Pay Balance'),
    note: d.note ? String(d.note) : undefined,
  };
}

/**
 * Checks whether the signed-in user's wallet already exists; if not, atomically
 * seeds the wallet summary, initial contacts, and starter transfers in one writeBatch.
 */
export async function ensureUserWalletSeeded(user: User): Promise<WalletSummary> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid ?? user.uid),
        balance: Number(data.balance ?? 0),
        accountHolder: String(data.accountHolder ?? 'Android Pay Member'),
        accountHandle: String(data.accountHandle ?? '$member'),
        cardLast4: String(data.cardLast4 ?? '4821'),
        seeded: Boolean(data.seeded),
      };
    }

    const seed = buildSeedBatchOps(user);
    const batch = writeBatch(db);
    batch.set(userRef, seed.walletData);
    for (const contact of seed.contacts) {
      batch.set(doc(db, 'users', user.uid, 'contacts', contact.id), contact.payload);
    }
    for (const transfer of seed.transfers) {
      batch.set(doc(db, 'users', user.uid, 'transfers', transfer.id), transfer.payload);
    }
    await batch.commit();

    return {
      uid: user.uid,
      balance: seed.walletData.balance,
      accountHolder: seed.walletData.accountHolder,
      accountHandle: seed.walletData.accountHandle,
      cardLast4: seed.walletData.cardLast4,
      seeded: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

/**
 * Subscribes only to the compact wallet summary document (1 document read).
 */
export function subscribeUserWallet(
  uid: string,
  onData: (wallet: WalletSummary) => void,
  onError: (error: unknown) => void
): () => void {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  return onSnapshot(
    userRef,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      onData({
        uid: String(data.uid ?? uid),
        balance: Number(data.balance ?? 0),
        accountHolder: String(data.accountHolder ?? 'Android Pay Member'),
        accountHandle: String(data.accountHandle ?? '$member'),
        cardLast4: String(data.cardLast4 ?? '4821'),
        seeded: Boolean(data.seeded),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, userPath);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

/**
 * Reads at most 4 favorite contacts for the Quick Recipients sidebar.
 */
export async function fetchQuickRecipients(uid: string): Promise<Contact[]> {
  const contactsPath = `users/${uid}/contacts`;
  try {
    const q = query(
      collection(db, 'users', uid, 'contacts'),
      where('ownerId', '==', uid),
      where('isFavorite', '==', true),
      orderBy('name', 'asc'),
      limit(QUICK_RECIPIENTS_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs.map(mapDocToContact);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, contactsPath);
  }
}

/**
 * Cursor-paginated contacts query (bounded to CONTACTS_PAGE_SIZE per page)
 * with optional prefix search using the nameLower composite index.
 */
export async function fetchContactsPage(
  uid: string,
  options?: {
    cursor?: QueryDocumentSnapshot | null;
    pageSize?: number;
    namePrefix?: string;
  }
): Promise<PaginatedResult<Contact>> {
  const contactsPath = `users/${uid}/contacts`;
  const pageSize = options?.pageSize ?? CONTACTS_PAGE_SIZE;
  const prefix = options?.namePrefix?.trim().toLowerCase() ?? '';

  try {
    const constraints = [where('ownerId', '==', uid)];

    const q = prefix
      ? query(
          collection(db, 'users', uid, 'contacts'),
          ...constraints,
          where('nameLower', '>=', prefix),
          where('nameLower', '<=', `${prefix}\uf8ff`),
          orderBy('nameLower', 'asc'),
          orderBy(documentId()),
          ...(options?.cursor ? [startAfter(options.cursor)] : []),
          limit(pageSize + 1)
        )
      : query(
          collection(db, 'users', uid, 'contacts'),
          ...constraints,
          orderBy('name', 'asc'),
          orderBy(documentId()),
          ...(options?.cursor ? [startAfter(options.cursor)] : []),
          limit(pageSize + 1)
        );

    const snap = await getDocs(q);
    const hasMore = snap.docs.length > pageSize;
    const docs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    return {
      items: docs.map(mapDocToContact),
      nextCursor: docs.length > 0 ? docs[docs.length - 1] : null,
      hasMore,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, contactsPath);
  }
}

/**
 * Cursor-paginated transfers query (bounded to TRANSFERS_PAGE_SIZE per page)
 * with server-side direction filtering backed by composite indexes.
 */
export async function fetchTransfersPage(
  uid: string,
  options?: {
    direction?: TransferDirection | 'all';
    cursor?: QueryDocumentSnapshot | null;
    pageSize?: number;
  }
): Promise<PaginatedResult<PeerTransfer>> {
  const transfersPath = `users/${uid}/transfers`;
  const pageSize = options?.pageSize ?? TRANSFERS_PAGE_SIZE;
  const direction = options?.direction ?? 'all';

  try {
    const q =
      direction === 'all'
        ? query(
            collection(db, 'users', uid, 'transfers'),
            where('ownerId', '==', uid),
            orderBy('dateIso', 'desc'),
            orderBy(documentId()),
            ...(options?.cursor ? [startAfter(options.cursor)] : []),
            limit(pageSize + 1)
          )
        : query(
            collection(db, 'users', uid, 'transfers'),
            where('ownerId', '==', uid),
            where('direction', '==', direction),
            orderBy('dateIso', 'desc'),
            orderBy(documentId()),
            ...(options?.cursor ? [startAfter(options.cursor)] : []),
            limit(pageSize + 1)
          );

    const snap = await getDocs(q);
    const hasMore = snap.docs.length > pageSize;
    const docs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    return {
      items: docs.map(mapDocToTransfer),
      nextCursor: docs.length > 0 ? docs[docs.length - 1] : null,
      hasMore,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, transfersPath);
  }
}

/**
 * Executes a peer transfer atomically across three documents in a single
 * Firestore transaction: updates wallet balance, increments recipient transferCount
 * + lastSentIso, and writes the immutable PeerTransfer ledger entry.
 */
export async function executeFirestoreTransfer(
  uid: string,
  params: {
    recipient: Contact;
    amount: number;
    note: string;
    fundingSource: string;
  }
): Promise<{ createdTransfer: PeerTransfer; nextBalance: number }> {
  const sendAmount = roundCents(params.amount);
  if (
    sendAmount < BLUEPRINT_LIMITS.MIN_TRANSFER_AMOUNT ||
    sendAmount > BLUEPRINT_LIMITS.MAX_TRANSFER_AMOUNT
  ) {
    throw new Error('Transfer amount is outside allowed limits.');
  }

  const nowIso = new Date().toISOString();
  const referenceCode = generateReferenceCode();
  const transferId = `p2p-${Date.now()}-${referenceCode.slice(3, 6)}`;
  const trimmedNote = params.note.trim().slice(0, BLUEPRINT_LIMITS.NOTE_MAX_LENGTH);
  const safeFundingSource = params.fundingSource
    .trim()
    .slice(0, BLUEPRINT_LIMITS.FUNDING_SOURCE_MAX_LENGTH);

  const userRef = doc(db, 'users', uid);
  const contactRef = doc(db, 'users', uid, 'contacts', params.recipient.id);
  const transferRef = doc(db, 'users', uid, 'transfers', transferId);

  try {
    const nextBalance = await runTransaction(db, async (transaction) => {
      const [userSnap, contactSnap] = await Promise.all([
        transaction.get(userRef),
        transaction.get(contactRef),
      ]);

      if (!userSnap.exists()) {
        throw new Error('Wallet profile does not exist.');
      }
      if (!contactSnap.exists()) {
        throw new Error('Selected recipient contact could not be found.');
      }

      const currentBalance = Number(userSnap.data().balance ?? 0);
      if (sendAmount > roundCents(currentBalance)) {
        throw new Error('Insufficient Android Pay balance.');
      }

      const updatedBalance = roundCents(currentBalance - sendAmount);
      const currentTransferCount = Number(contactSnap.data().transferCount ?? 0);

      const transferDoc: Record<string, unknown> = {
        ownerId: uid,
        referenceCode,
        contactId: params.recipient.id,
        contactName: params.recipient.name.slice(0, BLUEPRINT_LIMITS.NAME_MAX_LENGTH),
        contactHandle: params.recipient.handle.slice(0, BLUEPRINT_LIMITS.HANDLE_MAX_LENGTH),
        direction: 'sent',
        status: 'completed',
        amount: sendAmount,
        dateIso: nowIso,
        fundingSource: safeFundingSource,
        createdAt: serverTimestamp(),
      };
      if (params.recipient.avatarUrl) {
        transferDoc.avatarUrl = params.recipient.avatarUrl.slice(0, 300);
      }
      if (trimmedNote) {
        transferDoc.note = trimmedNote;
      }

      transaction.update(userRef, {
        balance: updatedBalance,
        updatedAt: serverTimestamp(),
      });
      transaction.update(contactRef, {
        lastSentIso: nowIso,
        transferCount: currentTransferCount + 1,
        updatedAt: serverTimestamp(),
      });
      transaction.set(transferRef, transferDoc);

      return updatedBalance;
    });

    const createdTransfer: PeerTransfer = {
      id: transferId,
      referenceCode,
      contactId: params.recipient.id,
      contactName: params.recipient.name.slice(0, BLUEPRINT_LIMITS.NAME_MAX_LENGTH),
      contactHandle: params.recipient.handle.slice(0, BLUEPRINT_LIMITS.HANDLE_MAX_LENGTH),
      avatarUrl: params.recipient.avatarUrl,
      direction: 'sent',
      status: 'completed',
      amount: sendAmount,
      dateIso: nowIso,
      fundingSource: safeFundingSource,
      note: trimmedNote || undefined,
    };

    return { createdTransfer, nextBalance };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/transfers/${transferId}`);
  }
}

/**
 * Resets the signed-in user's demo transfers and contacts in bounded batches.
 */
export async function resetFirestoreWallet(user: User): Promise<void> {
  const uid = user.uid;
  const userRef = doc(db, 'users', uid);

  try {
    const [transfersSnap, contactsSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'users', uid, 'transfers'),
          where('ownerId', '==', uid),
          limit(100)
        )
      ),
      getDocs(
        query(
          collection(db, 'users', uid, 'contacts'),
          where('ownerId', '==', uid),
          limit(100)
        )
      ),
    ]);

    if (!transfersSnap.empty || !contactsSnap.empty) {
      const cleanupBatch = writeBatch(db);
      for (const snap of transfersSnap.docs) {
        cleanupBatch.delete(snap.ref);
      }
      for (const snap of contactsSnap.docs) {
        cleanupBatch.delete(snap.ref);
      }
      await cleanupBatch.commit();
    }

    const seed = buildSeedBatchOps(user);
    const restoreBatch = writeBatch(db);
    restoreBatch.update(userRef, {
      balance: seed.walletData.balance,
      updatedAt: serverTimestamp(),
    });
    for (const contact of seed.contacts) {
      restoreBatch.set(doc(db, 'users', uid, 'contacts', contact.id), contact.payload);
    }
    for (const transfer of seed.transfers) {
      restoreBatch.set(doc(db, 'users', uid, 'transfers', transfer.id), transfer.payload);
    }
    await restoreBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}
