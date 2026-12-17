import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type {
  Contact,
  PeerTransfer,
  WalletTransferState,
} from '../types/transfer';
import {
  formatCurrency,
  searchContacts,
  validateTransfer,
} from '../utils/transferLogic';
import { ContactAvatar } from './ContactAvatar';

interface PeerToPeerTransferScreenProps {
  wallet: WalletTransferState;
  quickRecipients?: Contact[];
  initialRecipient: Contact | null;
  resetSignal: number;
  hasMoreContacts?: boolean;
  loadingMoreContacts?: boolean;
  onLoadMoreContacts?: () => void;
  onExecuteTransfer: (params: {
    recipient: Contact;
    amount: number;
    note: string;
    fundingSource: string;
  }) => PeerTransfer | Promise<PeerTransfer>;
  onViewActivity: () => void;
  onResetDemo: () => void;
}

type TransferStep = 'compose' | 'confirm' | 'success';

const QUICK_AMOUNTS = ['20', '50', '100', '250'];

export function PeerToPeerTransferScreen({
  wallet,
  quickRecipients,
  initialRecipient,
  resetSignal,
  hasMoreContacts = false,
  loadingMoreContacts = false,
  onLoadMoreContacts,
  onExecuteTransfer,
  onViewActivity,
  onResetDemo,
}: PeerToPeerTransferScreenProps) {
  const [step, setStep] = useState<TransferStep>('compose');
  const [contactQuery, setContactQuery] = useState('');
  const [selectedRecipient, setSelectedRecipient] = useState<Contact | null>(
    initialRecipient
  );
  const [amountInput, setAmountInput] = useState('');
  const [note, setNote] = useState('');
  const [fundingSource, setFundingSource] = useState('Android Pay Balance');
  const [showErrors, setShowErrors] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedTransfer, setCompletedTransfer] =
    useState<PeerTransfer | null>(null);

  useEffect(() => {
    if (initialRecipient) {
      setSelectedRecipient(initialRecipient);
      setShowErrors(false);
      setStep('compose');
    }
  }, [initialRecipient]);

  useEffect(() => {
    if (resetSignal > 0) {
      setSelectedRecipient(null);
      setContactQuery('');
      setAmountInput('');
      setNote('');
      setShowErrors(false);
      setCompletedTransfer(null);
      setStep('compose');
    }
  }, [resetSignal]);

  const matchingContacts = searchContacts(wallet.contacts, contactQuery);
  const validation = validateTransfer(
    { recipient: selectedRecipient, amountInput, note },
    wallet.balance
  );

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowErrors(true);
    if (!validation.valid) return;
    setStep('confirm');
  };

  const handleConfirmSend = async () => {
    if (!selectedRecipient || !validation.valid || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const created = await onExecuteTransfer({
        recipient: selectedRecipient,
        amount: validation.parsedAmount,
        note,
        fundingSource,
      });
      setCompletedTransfer(created);
      setStep('success');
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Unable to complete transfer. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetCompose = () => {
    setSelectedRecipient(null);
    setContactQuery('');
    setAmountInput('');
    setNote('');
    setShowErrors(false);
    setCompletedTransfer(null);
    setStep('compose');
  };

  return (
    <section
      aria-labelledby="p2p-heading"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
    >
      {/* Left: Peer-to-Peer Transfer Flow */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h1
              id="p2p-heading"
              className="text-xl sm:text-2xl font-display font-bold text-slate-900"
            >
              Send Money
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Search a contact, enter an amount and note, then review before sending.
            </p>
          </div>

          <ol
            aria-label="Transfer progress"
            className="flex items-center gap-3 text-xs font-medium shrink-0"
          >
            <li
              className={
                step === 'compose'
                  ? 'text-emerald-700 font-semibold'
                  : 'text-slate-500'
              }
            >
              1. Details
            </li>
            <span aria-hidden="true" className="text-slate-300">
              /
            </span>
            <li
              className={
                step === 'confirm'
                  ? 'text-emerald-700 font-semibold'
                  : 'text-slate-500'
              }
            >
              2. Confirm
            </li>
            <span aria-hidden="true" className="text-slate-300">
              /
            </span>
            <li
              className={
                step === 'success'
                  ? 'text-emerald-700 font-semibold'
                  : 'text-slate-500'
              }
            >
              3. Receipt
            </li>
          </ol>
        </div>

        {step === 'compose' && (
          <form onSubmit={handleReviewSubmit} noValidate className="mt-5 space-y-4">
            {/* Contact Search & Selection */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="contact-search"
                  className="text-sm font-semibold text-slate-900"
                >
                  Recipient
                </label>
                {selectedRecipient && (
                  <button
                    type="button"
                    onClick={() => setSelectedRecipient(null)}
                    className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
                  >
                    Change contact
                  </button>
                )}
              </div>

              {selectedRecipient ? (
                <div
                  data-testid="selected-recipient"
                  className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ContactAvatar
                      name={selectedRecipient.name}
                      initials={selectedRecipient.initials}
                      avatarUrl={selectedRecipient.avatarUrl}
                      accentTone={selectedRecipient.accentTone}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {selectedRecipient.name}
                      </p>
                      <p className="text-xs text-slate-600 truncate">
                        <span className="font-mono">{selectedRecipient.handle}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{selectedRecipient.email}</span>
                      </p>
                    </div>
                  </div>
                  <CheckCircle2
                    className="w-5 h-5 text-emerald-600 shrink-0"
                    aria-hidden="true"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="relative">
                    <Search
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="contact-search"
                      type="search"
                      value={contactQuery}
                      onChange={(e) => setContactQuery(e.target.value)}
                      placeholder="Search name, $handle, or email"
                      className="w-full h-11 pl-10 pr-3 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  {matchingContacts.length === 0 ? (
                    <p className="text-sm text-slate-500 py-5 text-center border border-dashed border-slate-200 rounded-xl">
                      No contacts found matching &ldquo;{contactQuery}&rdquo;.
                    </p>
                  ) : (
                    <ul
                      aria-label="Available contacts"
                      className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[192px] sm:max-h-none overflow-y-auto pr-1 pb-1"
                    >
                      {matchingContacts.map((contact) => (
                        <li key={contact.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRecipient(contact);
                              setShowErrors(false);
                            }}
                            className="w-full px-3 py-2.5 min-h-[52px] rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-slate-50 flex items-center gap-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600"
                          >
                            <ContactAvatar
                              name={contact.name}
                              initials={contact.initials}
                              avatarUrl={contact.avatarUrl}
                              accentTone={contact.accentTone}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-slate-900 truncate">
                                {contact.name}
                              </p>
                              <p className="text-xs font-mono text-slate-500 truncate">
                                {contact.handle}
                              </p>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {hasMoreContacts && onLoadMoreContacts && (
                    <div className="flex justify-center pt-1">
                      <button
                        type="button"
                        onClick={onLoadMoreContacts}
                        disabled={loadingMoreContacts}
                        className="px-4 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors disabled:opacity-50"
                      >
                        {loadingMoreContacts ? 'Loading contacts...' : 'Load more contacts'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {showErrors && validation.errors.recipient && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {validation.errors.recipient}
                </p>
              )}
            </div>

            {/* Amount & Quick Amount Buttons */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="transfer-amount"
                  className="text-sm font-semibold text-slate-900"
                >
                  Amount (USD)
                </label>
                <span className="text-xs text-slate-500 tabular-nums">
                  Available: {formatCurrency(wallet.balance)}
                </span>
              </div>

              <div className="relative">
                <span
                  aria-hidden="true"
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-display font-bold text-slate-400"
                >
                  $
                </span>
                <input
                  id="transfer-amount"
                  type="text"
                  inputMode="decimal"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="0.00"
                  className="w-full h-14 pl-10 pr-4 rounded-xl border border-slate-200 text-2xl font-display font-bold tabular-nums text-slate-900 placeholder:text-slate-300 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {QUICK_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmountInput(preset)}
                    className="px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-xs font-medium tabular-nums text-slate-700 transition-colors"
                  >
                    ${preset}
                  </button>
                ))}
              </div>

              {showErrors && validation.errors.amount && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {validation.errors.amount}
                </p>
              )}
            </div>

            {/* Funding Source & Note */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label
                  htmlFor="funding-source"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Pay With
                </label>
                <select
                  id="funding-source"
                  value={fundingSource}
                  onChange={(e) => setFundingSource(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                >
                  <option value="Android Pay Balance">
                    Android Pay Balance ({formatCurrency(wallet.balance)})
                  </option>
                  <option value="Checking ••9014 via Android Pay">
                    Checking ••9014 (Instant Backup)
                  </option>
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="transfer-note"
                    className="block text-sm font-semibold text-slate-900"
                  >
                    Note (Optional)
                  </label>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {note.length}/140
                  </span>
                </div>
                <input
                  id="transfer-note"
                  type="text"
                  maxLength={140}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What is this for?"
                  className="w-full h-11 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
              >
                <span>Review Transfer</span>
              </button>
            </div>
          </form>
        )}

        {step === 'confirm' && selectedRecipient && (
          <div data-testid="transfer-confirmation" className="mt-6 space-y-6">
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <ContactAvatar
                  name={selectedRecipient.name}
                  initials={selectedRecipient.initials}
                  avatarUrl={selectedRecipient.avatarUrl}
                  accentTone={selectedRecipient.accentTone}
                  size="lg"
                />
                <div>
                  <p className="text-xs font-medium text-slate-500">Sending to</p>
                  <p className="text-lg font-display font-bold text-slate-900">
                    {selectedRecipient.name}
                  </p>
                  <p className="text-xs font-mono text-slate-600">
                    {selectedRecipient.handle}
                  </p>
                </div>
              </div>

              <div className="sm:text-right">
                <p className="text-xs font-medium text-slate-500">Total Amount</p>
                <p className="text-3xl font-display font-bold tabular-nums text-slate-900">
                  {formatCurrency(validation.parsedAmount)}
                </p>
              </div>
            </div>

            <dl className="divide-y divide-slate-100 text-sm">
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Funding Source</dt>
                <dd className="font-medium text-slate-900">{fundingSource}</dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Transfer Fee</dt>
                <dd className="font-medium text-emerald-700 tabular-nums">$0.00</dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Delivery Speed</dt>
                <dd className="font-medium text-slate-900">Instant</dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Note</dt>
                <dd className="font-medium text-slate-900">
                  {note.trim() || 'None'}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Projected Balance After Send</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(wallet.balance - validation.parsedAmount)}
                </dd>
              </div>
            </dl>

            {submitError && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {submitError}
              </p>
            )}

            <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setStep('compose')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors disabled:opacity-50"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back to Edit</span>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmSend}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{isSubmitting ? 'Sending...' : 'Confirm & Send'}</span>
              </button>
            </div>
          </div>
        )}

        {step === 'success' && completedTransfer && (
          <div
            data-testid="transfer-success"
            className="mt-6 py-6 text-center max-w-md mx-auto space-y-5"
          >
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
            </div>

            <div>
              <h2 className="text-2xl font-display font-bold text-slate-900">
                Transfer Sent
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {formatCurrency(completedTransfer.amount)} sent to{' '}
                {completedTransfer.contactName}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-2 text-left">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Reference</span>
                <span className="font-mono text-xs text-slate-800">
                  {completedTransfer.referenceCode}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">New Balance</span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {formatCurrency(wallet.balance)}
                </span>
              </div>
              {completedTransfer.note && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500">Note</span>
                  <span className="text-slate-800 truncate">
                    {completedTransfer.note}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onViewActivity}
                className="w-full sm:w-auto px-5 py-3 min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-colors"
              >
                View Recent Transfers
              </button>
              <button
                type="button"
                onClick={handleResetCompose}
                className="w-full sm:w-auto px-5 py-3 min-h-[48px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors"
              >
                Send Another Payment
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Sidebar: Balance Card, Protection, Quick Recipients */}
      <aside className="lg:col-span-4 space-y-6">
        <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-300">
                Android Pay Balance
              </p>
              <p
                data-testid="wallet-balance"
                className="mt-1.5 text-3xl font-display font-bold tabular-nums tracking-tight text-white"
              >
                {formatCurrency(wallet.balance)}
              </p>
            </div>
            <button
              type="button"
              onClick={onResetDemo}
              title="Reset demo balance and transfers"
              aria-label="Reset demo data"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <p className="pt-4 border-t border-white/10 text-xs text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{wallet.accountHolder}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{wallet.accountHandle}</span>
            <span aria-hidden="true">·</span>
            <span>Visa ••{wallet.cardLast4}</span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              className="w-5 h-5 text-emerald-600 shrink-0"
              aria-hidden="true"
            />
            <h2 className="text-base font-display font-semibold text-slate-900">
              Transfer Protection
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Peer-to-peer transfers settle instantly from your Android Pay balance with an explicit confirmation review before any funds leave your account.
          </p>
          <dl className="pt-3 border-t border-slate-100 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Single Transfer Limit</dt>
              <dd className="font-medium text-slate-900 tabular-nums">$10,000.00</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Transfer Fee</dt>
              <dd className="font-medium text-emerald-700">Free</dd>
            </div>
          </dl>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-display font-semibold text-slate-900">
            Quick Recipients
          </h2>
          <ul className="divide-y divide-slate-100">
            {(quickRecipients ?? wallet.contacts.slice(0, 4)).map((contact) => (
              <li key={contact.id} className="py-2.5 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRecipient(contact);
                    setShowErrors(false);
                    setStep('compose');
                  }}
                  className="w-full flex items-center justify-between gap-3 py-1 text-left hover:opacity-80 transition-opacity"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ContactAvatar
                      name={contact.name}
                      initials={contact.initials}
                      avatarUrl={contact.avatarUrl}
                      accentTone={contact.accentTone}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {contact.name}
                      </p>
                      <p className="text-xs font-mono text-slate-500 truncate">
                        {contact.handle}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-emerald-700 shrink-0">
                    Select
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </section>
  );
}
