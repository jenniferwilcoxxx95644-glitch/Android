import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  ChevronRight,
  CreditCard,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  DateRangePreset,
  Transaction,
  TransactionCategory,
  TransactionDirection,
  TransactionFilters,
  TransactionStatus,
} from '../types/wallet';
import { formatCurrency, formatShortDate } from '../utils/walletLogic';
import { ContactAvatar } from './ContactAvatar';
import { StatusIndicator } from './TransactionDetailModal';

interface TransactionHistoryScreenProps {
  transactions: Transaction[];
  filters: TransactionFilters;
  onChangeFilters: (next: TransactionFilters) => void;
  onResetFilters: () => void;
  onSelectTransaction: (tx: Transaction) => void;
}

const CATEGORIES: Array<TransactionCategory | 'All'> = [
  'All',
  'Transfers',
  'Dining',
  'Groceries',
  'Utilities',
  'Deposits',
  'Travel',
  'Subscriptions',
];

const DATE_PRESETS: Array<{ value: DateRangePreset; label: string }> = [
  { value: 'all', label: 'All Time' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
  { value: 'custom', label: 'Custom Range' },
];

const DIRECTION_TABS: Array<{ value: TransactionDirection | 'all'; label: string }> = [
  { value: 'all', label: 'All Activity' },
  { value: 'payment', label: 'Payments' },
  { value: 'deposit', label: 'Deposits' },
  { value: 'transfer', label: 'Transfers' },
];

export function TransactionHistoryScreen({
  transactions,
  filters,
  onChangeFilters,
  onResetFilters,
  onSelectTransaction,
}: TransactionHistoryScreenProps) {
  const hasActiveFilters =
    filters.search !== '' ||
    filters.category !== 'All' ||
    filters.direction !== 'all' ||
    filters.status !== 'all' ||
    filters.datePreset !== 'all';

  return (
    <section
      aria-labelledby="history-heading"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
    >
      {/* Header + Primary Filter Bar */}
      <div className="p-5 sm:p-6 border-b border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1
              id="history-heading"
              className="text-xl font-display font-bold text-slate-900"
            >
              Transaction History
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Review past payments, peer transfers, and deposits across your account.
            </p>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>

        {/* Direction Segmented Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter by transaction type"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full"
          >
            {DIRECTION_TABS.map((tab) => {
              const active = filters.direction === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() =>
                    onChangeFilters({ ...filters, direction: tab.value })
                  }
                  aria-pressed={active}
                  className={`px-3 py-2 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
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

          {/* Search, Category & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 flex-1 lg:max-w-2xl">
            <div className="relative sm:col-span-5">
              <label htmlFor="tx-search" className="sr-only">
                Search transactions
              </label>
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="tx-search"
                type="search"
                value={filters.search}
                onChange={(e) =>
                  onChangeFilters({ ...filters, search: e.target.value })
                }
                placeholder="Search merchant or note"
                className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="tx-category" className="sr-only">
                Filter by category
              </label>
              <div className="relative">
                <SlidersHorizontal
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <select
                  id="tx-category"
                  value={filters.category}
                  onChange={(e) =>
                    onChangeFilters({
                      ...filters,
                      category: e.target.value as TransactionCategory | 'All',
                    })
                  }
                  className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                >
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category === 'All' ? 'All Categories' : category}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="tx-status" className="sr-only">
                Filter by status
              </label>
              <select
                id="tx-status"
                value={filters.status}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    status: e.target.value as TransactionStatus | 'all',
                  })
                }
                className="w-full h-11 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
              >
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>
        </div>

        {/* Date Range Presets + Custom Date Picker */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 shrink-0">
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Date range</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {DATE_PRESETS.map((preset) => {
              const active = filters.datePreset === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() =>
                    onChangeFilters({ ...filters, datePreset: preset.value })
                  }
                  aria-pressed={active}
                  className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {filters.datePreset === 'custom' && (
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <span>From</span>
                <input
                  type="date"
                  value={filters.customStartDate}
                  onChange={(e) =>
                    onChangeFilters({
                      ...filters,
                      customStartDate: e.target.value,
                    })
                  }
                  className="h-9 px-2.5 rounded-lg border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </label>
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <span>To</span>
                <input
                  type="date"
                  value={filters.customEndDate}
                  onChange={(e) =>
                    onChangeFilters({
                      ...filters,
                      customEndDate: e.target.value,
                    })
                  }
                  className="h-9 px-2.5 rounded-lg border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Transaction Rows */}
      {transactions.length === 0 ? (
        <div
          data-testid="empty-transactions"
          className="px-6 py-16 text-center max-w-md mx-auto space-y-3"
        >
          <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <Search className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-display font-semibold text-slate-900">
            No matching transactions
          </h2>
          <p className="text-sm text-slate-500">
            Try adjusting your category, status, or date range filters to see earlier payments and deposits.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-2 inline-flex items-center justify-center px-4 py-2 min-h-[44px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-colors"
            >
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <ul
          data-testid="transaction-list"
          className="divide-y divide-slate-100"
        >
          {transactions.map((tx) => {
            const isDeposit = tx.direction === 'deposit';
            const isFailed = tx.status === 'failed';
            const initials = tx.counterparty
              .split(' ')
              .slice(0, 2)
              .map((part) => part[0])
              .join('')
              .toUpperCase();

            return (
              <li key={tx.id}>
                <button
                  type="button"
                  onClick={() => onSelectTransaction(tx)}
                  className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-emerald-600"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {tx.avatarUrl ? (
                      <ContactAvatar
                        name={tx.counterparty}
                        initials={initials}
                        avatarUrl={tx.avatarUrl}
                        size="md"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                          isDeposit
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {isDeposit ? (
                          <ArrowDownLeft className="w-5 h-5" />
                        ) : tx.direction === 'transfer' ? (
                          <ArrowUpRight className="w-5 h-5" />
                        ) : (
                          <CreditCard className="w-5 h-5" />
                        )}
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {tx.counterparty}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        <span>{tx.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">
                          {formatShortDate(tx.dateIso)}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{tx.paymentMethod}</span>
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
                          isFailed
                            ? 'text-slate-400 line-through'
                            : isDeposit
                              ? 'text-emerald-700'
                              : 'text-slate-900'
                        }`}
                      >
                        {formatCurrency(tx.amount, {
                          signed: true,
                          direction: tx.direction,
                        })}
                      </p>
                      <div className="mt-0.5 flex justify-end">
                        <StatusIndicator status={tx.status} />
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
      )}
    </section>
  );
}
