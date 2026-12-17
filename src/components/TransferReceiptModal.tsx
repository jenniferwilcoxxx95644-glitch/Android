import { CheckCircle2, Clock, Send, X } from 'lucide-react';
import type { PeerTransfer } from '../types/transfer';
import { formatCurrency, formatTransferDate } from '../utils/transferLogic';
import { ContactAvatar } from './ContactAvatar';

interface TransferReceiptModalProps {
  transfer: PeerTransfer | null;
  onClose: () => void;
  onSendAgain: (transfer: PeerTransfer) => void;
}

export function TransferReceiptModal({
  transfer,
  onClose,
  onSendAgain,
}: TransferReceiptModalProps) {
  if (!transfer) return null;

  const isReceived = transfer.direction === 'received';
  const initials = transfer.contactName
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-xl p-6 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <ContactAvatar
              name={transfer.contactName}
              initials={initials}
              avatarUrl={transfer.avatarUrl}
              size="md"
            />
            <div className="min-w-0">
              <h2
                id="receipt-modal-title"
                className="text-lg font-display font-bold text-slate-900 truncate"
              >
                {transfer.contactName}
              </h2>
              <p className="text-xs font-mono text-slate-500">
                {transfer.contactHandle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close transfer receipt"
            className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="py-5 border-y border-slate-200 flex items-baseline justify-between gap-4">
          <span
            className={`text-3xl font-display font-bold tabular-nums ${
              isReceived ? 'text-emerald-700' : 'text-slate-900'
            }`}
          >
            {formatCurrency(transfer.amount, {
              signed: true,
              direction: transfer.direction,
            })}
          </span>

          <TransferStatusLabel status={transfer.status} />
        </div>

        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Date &amp; Time</dt>
            <dd className="text-slate-900 font-medium tabular-nums text-right">
              {formatTransferDate(transfer.dateIso)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Funding Source</dt>
            <dd className="text-slate-900 font-medium text-right">
              {transfer.fundingSource}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Reference ID</dt>
            <dd className="font-mono text-xs text-slate-700 text-right">
              {transfer.referenceCode}
            </dd>
          </div>
          {transfer.note && (
            <div className="pt-2 border-t border-slate-100">
              <dt className="text-slate-500 text-xs mb-1">Note</dt>
              <dd className="text-slate-800">{transfer.note}</dd>
            </div>
          )}
        </dl>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => onSendAgain(transfer)}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>Send Again</span>
          </button>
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

export function TransferStatusLabel({ status }: { status: PeerTransfer['status'] }) {
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Completed</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Pending</span>
    </span>
  );
}
