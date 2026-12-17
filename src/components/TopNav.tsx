import { ArrowLeftRight, History, LogIn, LogOut, Send, Users } from 'lucide-react';
import type { AppView } from '../types/transfer';

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onNewTransfer: () => void;
  userEmail?: string | null;
  authReady?: boolean;
  authBusy?: boolean;
  onSignIn?: () => void;
  onSignOut?: () => void;
}

export function TopNav({
  activeView,
  onNavigate,
  onNewTransfer,
  userEmail,
  authReady = true,
  authBusy = false,
  onSignIn,
  onSignOut,
}: TopNavProps) {
  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('transfer')}
            className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 rounded"
          >
            Android Pay
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-8 h-full"
          >
            <button
              type="button"
              onClick={() => onNavigate('transfer')}
              aria-current={activeView === 'transfer' ? 'page' : undefined}
              className={`h-full px-1 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                activeView === 'transfer'
                  ? 'border-emerald-600 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Send Money
            </button>
            <button
              type="button"
              onClick={() => onNavigate('activity')}
              aria-current={activeView === 'activity' ? 'page' : undefined}
              className={`h-full px-1 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                activeView === 'activity'
                  ? 'border-emerald-600 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Recent Transfers
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contacts')}
              aria-current={activeView === 'contacts' ? 'page' : undefined}
              className={`h-full px-1 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                activeView === 'contacts'
                  ? 'border-emerald-600 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Contacts
            </button>
          </nav>

          {/* Zone 3: Auth action + primary action */}
          <div className="flex items-center gap-2.5 shrink-0">
            {authReady && (
              userEmail ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={authBusy}
                  title={`Signed in as ${userEmail}`}
                  aria-label={`Sign out (${userEmail})`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <LogOut className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={authBusy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  <span>Sign in</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={onNewTransfer}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-sm font-medium transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">New Transfer</span>
              <span className="sm:hidden">Send</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-3"
      >
        <button
          type="button"
          onClick={() => onNavigate('transfer')}
          aria-current={activeView === 'transfer' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
            activeView === 'transfer' ? 'text-emerald-700' : 'text-slate-600'
          }`}
        >
          <ArrowLeftRight className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] font-medium mt-1 whitespace-nowrap">Send</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('activity')}
          aria-current={activeView === 'activity' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
            activeView === 'activity' ? 'text-emerald-700' : 'text-slate-600'
          }`}
        >
          <History className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] font-medium mt-1 whitespace-nowrap">Activity</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('contacts')}
          aria-current={activeView === 'contacts' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
            activeView === 'contacts' ? 'text-emerald-700' : 'text-slate-600'
          }`}
        >
          <Users className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] font-medium mt-1 whitespace-nowrap">Contacts</span>
        </button>
      </nav>
    </>
  );
}
