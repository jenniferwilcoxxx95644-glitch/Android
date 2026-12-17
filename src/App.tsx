import { useCallback, useEffect, useState } from 'react';
import type { QueryDocumentSnapshot } from 'firebase/firestore';
import { ContactsDirectoryScreen } from './components/ContactsDirectoryScreen';
import { PeerToPeerTransferScreen } from './components/PeerToPeerTransferScreen';
import { RecentTransfersScreen } from './components/RecentTransfersScreen';
import { TopNav } from './components/TopNav';
import { TransferReceiptModal } from './components/TransferReceiptModal';
import { useFirebaseAuth } from './context/FirebaseContext';
import {
  ensureUserWalletSeeded,
  executeFirestoreTransfer,
  fetchContactsPage,
  fetchQuickRecipients,
  fetchTransfersPage,
  resetFirestoreWallet,
  subscribeUserWallet,
  type WalletSummary,
} from './services/firestoreWallet';
import type {
  AppView,
  Contact,
  PeerTransfer,
  TransferDirection,
  WalletTransferState,
} from './types/transfer';
import {
  loadWalletState,
  resetWalletState,
  saveWalletState,
} from './utils/storage';
import { executeTransfer } from './utils/transferLogic';

export default function App() {
  const {
    authReady,
    user,
    authBusy,
    authError,
    signInWithGoogle,
    signOutUser,
  } = useFirebaseAuth();

  // Signed-out local demo state
  const [localWallet, setLocalWallet] = useState<WalletTransferState>(() =>
    loadWalletState()
  );

  // Authenticated Firestore state
  const [cloudSummary, setCloudSummary] = useState<WalletSummary | null>(null);
  const [quickRecipients, setQuickRecipients] = useState<Contact[]>([]);
  const [cloudContacts, setCloudContacts] = useState<Contact[]>([]);
  const [contactsCursor, setContactsCursor] =
    useState<QueryDocumentSnapshot | null>(null);
  const [hasMoreContacts, setHasMoreContacts] = useState(false);
  const [loadingMoreContacts, setLoadingMoreContacts] = useState(false);

  const [cloudTransfers, setCloudTransfers] = useState<PeerTransfer[]>([]);
  const [transfersCursor, setTransfersCursor] =
    useState<QueryDocumentSnapshot | null>(null);
  const [hasMoreTransfers, setHasMoreTransfers] = useState(false);
  const [loadingTransfers, setLoadingTransfers] = useState(false);
  const [loadingMoreTransfers, setLoadingMoreTransfers] = useState(false);
  const [transferDirection, setTransferDirection] = useState<
    TransferDirection | 'all'
  >('all');
  const [cloudError, setCloudError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<AppView>('transfer');
  const [selectedRecipient, setSelectedRecipient] = useState<Contact | null>(
    null
  );
  const [selectedReceipt, setSelectedReceipt] = useState<PeerTransfer | null>(
    null
  );
  const [resetSignal, setResetSignal] = useState(0);

  useEffect(() => {
    saveWalletState(localWallet);
  }, [localWallet]);

  const loadInitialCloudCollections = useCallback(
    async (uid: string, direction: TransferDirection | 'all') => {
      setLoadingTransfers(true);
      try {
        const [quick, contactsPage, transfersPage] = await Promise.all([
          fetchQuickRecipients(uid),
          fetchContactsPage(uid),
          fetchTransfersPage(uid, { direction }),
        ]);
        setQuickRecipients(quick);
        setCloudContacts(contactsPage.items);
        setContactsCursor(contactsPage.nextCursor);
        setHasMoreContacts(contactsPage.hasMore);

        setCloudTransfers(transfersPage.items);
        setTransfersCursor(transfersPage.nextCursor);
        setHasMoreTransfers(transfersPage.hasMore);
        setCloudError(null);
      } catch (error) {
        setCloudError(
          error instanceof Error
            ? error.message
            : 'Unable to load wallet records.'
        );
      } finally {
        setLoadingTransfers(false);
      }
    },
    []
  );

  // Auth readiness gate + single-document wallet listener
  useEffect(() => {
    if (!authReady) return;

    if (!user) {
      setCloudSummary(null);
      setQuickRecipients([]);
      setCloudContacts([]);
      setContactsCursor(null);
      setHasMoreContacts(false);
      setCloudTransfers([]);
      setTransfersCursor(null);
      setHasMoreTransfers(false);
      setCloudError(null);
      return;
    }

    let cancelled = false;
    let unsubscribeWallet: (() => void) | null = null;

    void (async () => {
      try {
        const initialSummary = await ensureUserWalletSeeded(user);
        if (cancelled) return;
        setCloudSummary(initialSummary);

        unsubscribeWallet = subscribeUserWallet(
          user.uid,
          (summary) => {
            if (!cancelled) setCloudSummary(summary);
          },
          (err) => {
            if (!cancelled) {
              setCloudError(
                err instanceof Error ? err.message : 'Wallet sync interrupted.'
              );
            }
          }
        );

        await loadInitialCloudCollections(user.uid, 'all');
      } catch (error) {
        if (!cancelled) {
          setCloudError(
            error instanceof Error
              ? error.message
              : 'Unable to initialize Android Pay wallet.'
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      unsubscribeWallet?.();
    };
  }, [authReady, user, loadInitialCloudCollections]);

  const handleLoadMoreContacts = async () => {
    if (!user || !contactsCursor || loadingMoreContacts) return;
    setLoadingMoreContacts(true);
    try {
      const nextPage = await fetchContactsPage(user.uid, {
        cursor: contactsCursor,
      });
      setCloudContacts((prev) => [...prev, ...nextPage.items]);
      setContactsCursor(nextPage.nextCursor);
      setHasMoreContacts(nextPage.hasMore);
    } finally {
      setLoadingMoreContacts(false);
    }
  };

  const handleDirectionChange = async (
    nextDirection: TransferDirection | 'all'
  ) => {
    setTransferDirection(nextDirection);
    if (!user) return;
    setLoadingTransfers(true);
    try {
      const firstPage = await fetchTransfersPage(user.uid, {
        direction: nextDirection,
      });
      setCloudTransfers(firstPage.items);
      setTransfersCursor(firstPage.nextCursor);
      setHasMoreTransfers(firstPage.hasMore);
    } finally {
      setLoadingTransfers(false);
    }
  };

  const handleLoadMoreTransfers = async () => {
    if (!user || !transfersCursor || loadingMoreTransfers) return;
    setLoadingMoreTransfers(true);
    try {
      const nextPage = await fetchTransfersPage(user.uid, {
        direction: transferDirection,
        cursor: transfersCursor,
      });
      setCloudTransfers((prev) => [...prev, ...nextPage.items]);
      setTransfersCursor(nextPage.nextCursor);
      setHasMoreTransfers(nextPage.hasMore);
    } finally {
      setLoadingMoreTransfers(false);
    }
  };

  const effectiveWallet: WalletTransferState = user
    ? {
        balance: cloudSummary?.balance ?? 4285.5,
        accountHolder:
          cloudSummary?.accountHolder || user.displayName || 'Android Pay User',
        accountHandle: cloudSummary?.accountHandle || '$member',
        cardLast4: cloudSummary?.cardLast4 || '4821',
        contacts: cloudContacts,
        transfers: cloudTransfers,
      }
    : localWallet;

  const handleStartTransfer = (contact: Contact | null = null) => {
    setSelectedRecipient(contact);
    if (!contact) {
      setResetSignal((n) => n + 1);
    }
    setActiveView('transfer');
  };

  const handleExecuteTransfer = async (params: {
    recipient: Contact;
    amount: number;
    note: string;
    fundingSource: string;
  }): Promise<PeerTransfer> => {
    if (!user) {
      const { nextState, createdTransfer } = executeTransfer(localWallet, params);
      setLocalWallet(nextState);
      return createdTransfer;
    }

    const { createdTransfer, nextBalance } = await executeFirestoreTransfer(
      user.uid,
      params
    );

    setCloudSummary((prev) =>
      prev ? { ...prev, balance: nextBalance } : prev
    );
    setCloudContacts((prev) =>
      prev.map((c) =>
        c.id === params.recipient.id
          ? {
              ...c,
              lastSentIso: createdTransfer.dateIso,
              transferCount: (c.transferCount ?? 0) + 1,
            }
          : c
      )
    );
    if (transferDirection === 'all' || transferDirection === 'sent') {
      setCloudTransfers((prev) => [createdTransfer, ...prev]);
    }
    return createdTransfer;
  };

  const handleSendAgain = (transfer: PeerTransfer) => {
    const contact =
      effectiveWallet.contacts.find((c) => c.id === transfer.contactId) ??
      quickRecipients.find((c) => c.id === transfer.contactId) ??
      null;
    setSelectedReceipt(null);
    handleStartTransfer(contact);
  };

  const handleResetDemo = async () => {
    if (!user) {
      const fresh = resetWalletState();
      setLocalWallet(fresh);
      setSelectedRecipient(null);
      setResetSignal((n) => n + 1);
      return;
    }

    await resetFirestoreWallet(user);
    setSelectedRecipient(null);
    setResetSignal((n) => n + 1);
    await loadInitialCloudCollections(user.uid, transferDirection);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 md:pb-12">
      <TopNav
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
        }}
        onNewTransfer={() => handleStartTransfer(null)}
        userEmail={user?.email}
        authReady={authReady}
        authBusy={authBusy}
        onSignIn={signInWithGoogle}
        onSignOut={signOutUser}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-5">
        {authReady && !user && (
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-slate-600">
              Previewing local demo wallet. Sign in with Google to save and sync your transfers securely.
            </p>
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={authBusy}
              className="self-start sm:self-auto px-3.5 py-2 min-h-[36px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {authBusy ? 'Signing in...' : 'Sign in with Google'}
            </button>
          </div>
        )}

        {(authError || cloudError) && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-xs sm:text-sm"
          >
            {authError || cloudError}
          </div>
        )}

        {activeView === 'transfer' && (
          <PeerToPeerTransferScreen
            wallet={effectiveWallet}
            quickRecipients={user ? quickRecipients : undefined}
            initialRecipient={selectedRecipient}
            resetSignal={resetSignal}
            hasMoreContacts={user ? hasMoreContacts : false}
            loadingMoreContacts={loadingMoreContacts}
            onLoadMoreContacts={user ? handleLoadMoreContacts : undefined}
            onExecuteTransfer={handleExecuteTransfer}
            onViewActivity={() => setActiveView('activity')}
            onResetDemo={handleResetDemo}
          />
        )}

        {activeView === 'activity' && (
          <RecentTransfersScreen
            transfers={effectiveWallet.transfers}
            direction={user ? transferDirection : undefined}
            onDirectionChange={user ? handleDirectionChange : undefined}
            hasMore={user ? hasMoreTransfers : false}
            loading={user ? loadingTransfers : false}
            loadingMore={loadingMoreTransfers}
            onLoadMore={user ? handleLoadMoreTransfers : undefined}
            onSelectTransfer={setSelectedReceipt}
            onStartNewTransfer={() => handleStartTransfer(null)}
          />
        )}

        {activeView === 'contacts' && (
          <ContactsDirectoryScreen
            contacts={effectiveWallet.contacts}
            transfers={effectiveWallet.transfers}
            hasMore={user ? hasMoreContacts : false}
            loadingMore={loadingMoreContacts}
            onLoadMore={user ? handleLoadMoreContacts : undefined}
            onSendToContact={(contact) => handleStartTransfer(contact)}
          />
        )}
      </main>

      <TransferReceiptModal
        transfer={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
        onSendAgain={handleSendAgain}
      />
    </div>
  );
}
