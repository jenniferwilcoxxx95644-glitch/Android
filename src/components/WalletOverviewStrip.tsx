import { ArrowDownLeft, ArrowUpRight, RotateCcw, Send } from 'lucide-react';
import type { Contact, WalletState } from '../types/wallet';
import { formatCurrency, type TransactionSummary } from '../utils/walletLogic';
import { ContactAvatar } from './ContactAvatar';

interface WalletOverviewStripProps {
  wallet: WalletState;
  summary: TransactionSummary;
  onQuickSendContact: (contact: Contact) => void;
  onSendMoney: () => void;
  onResetDemo: () => void;
}

export function WalletOverviewStrip({
  wallet,
  summary,
  onQuickSendContact,
  onSendMoney,
  onResetDemo,
}: WalletOverviewStripProps) {
  const quickContacts = wallet.contacts.filter((c) => c.isFavorite).slice(0, 4);

  return (
    <section
      aria-label="Account summary"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
    >
      {/* Left: Available Balance & Card Surface */}
      <div className="lg:col-span-5 bg-slate-900 text-white rounded-2xl p-6 flex flex-col justify-between gap-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-300 tracking-wide">
              Android Pay Balance
            </p>
            <p
              data-testid="wallet-balance"
              className="mt-2 text-3xl sm:text-4xl font-display font-bold tabular-nums tracking-tight text-white"
            >
              {formatCurrency(wallet.balance)}
            </p>
            <p className="mt-2 text-xs text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>{wallet.accountHolder}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{wallet.accountHandle}</span>
              <span aria-hidden="true">·</span>
              <span>Visa ••{wallet.cardLast4}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDemo}
            title="Reset demo transactions and balance"
            aria-label="Reset demo data"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-slate-300 tabular-nums">
            <span>Pending holds: </span>
            <span className="font-mono text-white">{formatCurrency(wallet.pendingBalance)}</span>
          </div>
          <button
            type="button"
            onClick={onSendMoney}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>Transfer Funds</span>
          </button>
        </div>
      </div>

      {/* Right: Activity Metrics & Quick P2P Contacts */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 sm:gap-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              <span>Deposits (Shown)</span>
            </div>
            <p
              data-testid="summary-deposits"
              className="mt-1.5 text-lg sm:text-2xl font-display font-bold tabular-nums text-emerald-700"
            >
              +{formatCurrency(summary.totalDeposits)}
            </p>
          </div>

          <div className="sm:border-l sm:border-slate-200 sm:pl-6">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
              <span>Payments &amp; Sent</span>
            </div>
            <p
              data-testid="summary-payments"
              className="mt-1.5 text-lg sm:text-2xl font-display font-bold tabular-nums text-slate-900"
            >
              -{formatCurrency(summary.totalPayments)}
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1 pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-l border-slate-100 sm:border-slate-200 sm:pl-6 flex sm:block items-baseline justify-between">
            <p className="text-xs font-medium text-slate-500">Filtered Entries</p>
            <div className="flex sm:block items-baseline gap-2">
              <p
                data-testid="summary-count"
                className="sm:mt-1.5 text-lg sm:text-2xl font-display font-bold tabular-nums text-slate-900"
              >
                {summary.count}
              </p>
              <p className="text-xs text-slate-500 sm:mt-0.5 tabular-nums">
                {summary.completedCount} completed · {summary.pendingCount} pending
              </p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-medium text-slate-600 shrink-0">
            Quick Send
          </span>
          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            {quickContacts.map((contact) => (
              <button
                key={contact.id}
                type="button"
                onClick={() => onQuickSendContact(contact)}
                className="inline-flex items-center gap-2 pr-3 pl-1.5 py-1.5 min-h-[44px] rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-left transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                <ContactAvatar
                  name={contact.name}
                  initials={contact.initials}
                  avatarUrl={contact.avatarUrl}
                  accentTone={contact.accentTone}
                  size="sm"
                />
                <span className="text-xs font-medium text-slate-800 whitespace-nowrap truncate">
                  {contact.name.split(' ')[0]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
