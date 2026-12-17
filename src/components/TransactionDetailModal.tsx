import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Send,
  X,
} from 'lucide-react';
import type { Transaction } from '../types/wallet';
import { formatCurrency, formatTransactionDate } from '../utils/walletLogic';

interface TransactionDetailModalProps {
  transaction: Transaction | null;
  onClose: () => void;
  onSendAgain?: (transaction: Transaction) => void;
}

export function TransactionDetailModal({
  transaction,
  onClose,
  onSendAgain,
}: TransactionDetailModalProps) {
  if (!transaction) return null;

  const isDeposit = transaction.direction === 'deposit';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-detail-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-xl p-6 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                isDeposit ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {isDeposit ? (
                <ArrowDownLeft className="w-5 h-5" aria-hidden="true" />
              ) : (
                <ArrowUpRight className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="tx-detail-title"
                className="text-lg font-display font-bold text-slate-900 truncate"
              >
                {transaction.counterparty}
              </h2>
              <p className="text-xs text-slate-500">
                {transaction.category} · {transaction.handle ?? transaction.paymentMethod}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction receipt"
            className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="py-5 border-y border-slate-200 flex items-baseline justify-between gap-4">
          <span
            className={`text-3xl font-display font-bold tabular-nums ${
              isDeposit ? 'text-emerald-700' : 'text-slate-900'
            }`}
          >
            {formatCurrency(transaction.amount, {
              signed: true,
              direction: transaction.direction,
            })}
          </span>

          <StatusIndicator status={transaction.status} />
        </div>

        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Date &amp; Time</dt>
            <dd className="text-slate-900 font-medium tabular-nums text-right">
              {formatTransactionDate(transaction.dateIso)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Payment Method</dt>
            <dd className="text-slate-900 font-medium text-right">
              {transaction.paymentMethod}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Reference ID</dt>
            <dd className="font-mono text-xs text-slate-700 text-right">
              {transaction.referenceCode}
            </dd>
          </div>
          {transaction.location && (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Location</dt>
              <dd className="text-slate-900 font-medium text-right">
                {transaction.location}
              </dd>
            </div>
          )}
          {transaction.note && (
            <div className="pt-2 border-t border-slate-100">
              <dt className="text-slate-500 text-xs mb-1">Note</dt>
              <dd className="text-slate-800">{transaction.note}</dd>
            </div>
          )}
        </dl>

        <div className="flex items-center justify-end gap-3 pt-2">
          {transaction.handle && onSendAgain && (
            <button
              type="button"
              onClick={() => onSendAgain(transaction)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>Send Again</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export function StatusIndicator({ status }: { status: Transaction['status'] }) {
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Completed</span>
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Pending</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Failed</span>
    </span>
  );
}
