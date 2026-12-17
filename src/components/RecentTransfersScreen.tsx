import { useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import type { PeerTransfer, TransferDirection } from '../types/transfer';
import {
  filterTransfers,
  formatCurrency,
  formatShortDate,
} from '../utils/transferLogic';
import { ContactAvatar } from './ContactAvatar';
import { TransferStatusLabel } from './TransferReceiptModal';

interface RecentTransfersScreenProps {
  transfers: PeerTransfer[];
  direction?: TransferDirection | 'all';
  onDirectionChange?: (direction: TransferDirection | 'all') => void;
  hasMore?: boolean;
  loading?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  onSelectTransfer: (transfer: PeerTransfer) => void;
  onStartNewTransfer: () => void;
}

const DIRECTION_TABS: Array<{ value: TransferDirection | 'all'; label: string }> = [
  { value: 'all', label: 'All Transfers' },
  { value: 'sent', label: 'Sent' },
  { value: 'received', label: 'Received' },
];

export function RecentTransfersScreen({
  transfers,
  direction: controlledDirection,
  onDirectionChange,
  hasMore = false,
  loading = false,
  loadingMore = false,
  onLoadMore,
  onSelectTransfer,
  onStartNewTransfer,
}: RecentTransfersScreenProps) {
  const [query, setQuery] = useState('');
  const [localDirection, setLocalDirection] = useState<TransferDirection | 'all'>('all');

  const activeDirection = controlledDirection ?? localDirection;
  const handleDirectionSelect = (nextDir: TransferDirection | 'all') => {
    setLocalDirection(nextDir);
    onDirectionChange?.(nextDir);
  };

  const filtered = filterTransfers(transfers, query, activeDirection);

  return (
    <section
      aria-labelledby="activity-heading"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
    >
      <div className="p-5 sm:p-6 border-b border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1
              id="activity-heading"
              className="text-xl font-display font-bold text-slate-900"
            >
              Recent Peer Transfers
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Review money sent to and received from your Android Pay contacts.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNewTransfer}
            className="self-start sm:self-auto px-4 py-2 min-h-[40px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            Send Money
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter transfers by direction"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start"
          >
            {DIRECTION_TABS.map((tab) => {
              const active = activeDirection === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => handleDirectionSelect(tab.value)}
                  aria-pressed={active}
                  className={`px-3 py-2 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-80">
            <label htmlFor="activity-search" className="sr-only">
              Search transfers
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="activity-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search contact, note, or reference"
              className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>
      </div>

      {loading && filtered.length === 0 ? (
        <div className="px-6 py-16 text-center text-sm text-slate-500">
          Loading transfers...
        </div>
      ) : filtered.length === 0 ? (
        <div className="px-6 py-16 text-center space-y-2">
          <p className="text-base font-display font-semibold text-slate-900">
            No matching transfers
          </p>
          <p className="text-sm text-slate-500">
            Clear your search or filter to view all peer-to-peer transfers.
          </p>
        </div>
      ) : (
        <>
          <ul data-testid="recent-transfers-list" className="divide-y divide-slate-100">
            {filtered.map((tx) => {
              const isReceived = tx.direction === 'received';
              const initials = tx.contactName
                .split(' ')
                .slice(0, 2)
                .map((p) => p[0])
                .join('')
                .toUpperCase();

              return (
                <li key={tx.id}>
                  <button
                    type="button"
                    onClick={() => onSelectTransfer(tx)}
                    className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-emerald-600"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <ContactAvatar
                        name={tx.contactName}
                        initials={initials}
                        avatarUrl={tx.avatarUrl}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {tx.contactName}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          <span className="font-mono">{tx.contactHandle}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums">
                            {formatShortDate(tx.dateIso)}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{tx.fundingSource}</span>
                        </p>
                        {tx.note && (
                          <p className="text-xs text-slate-600 mt-0.5 truncate">
                            {tx.note}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p
                          className={`text-sm sm:text-base font-display font-semibold tabular-nums ${
                            isReceived ? 'text-emerald-700' : 'text-slate-900'
                          }`}
                        >
                          {formatCurrency(tx.amount, {
                            signed: true,
                            direction: tx.direction,
                          })}
                        </p>
                        <div className="mt-0.5 flex justify-end">
                          <TransferStatusLabel status={tx.status} />
                        </div>
                      </div>
                      <ChevronRight
                        className="w-4 h-4 text-slate-400 hidden sm:block"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          {hasMore && onLoadMore && (
            <div className="p-4 border-t border-slate-100 flex justify-center">
              <button
                type="button"
                onClick={onLoadMore}
                disabled={loadingMore}
                className="px-5 py-2.5 min-h-[44px] rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors disabled:opacity-50"
              >
                {loadingMore ? 'Loading more transfers...' : 'Load more transfers'}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
