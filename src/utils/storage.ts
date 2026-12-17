import { INITIAL_WALLET_STATE } from '../data/seedTransferData';
import type { WalletTransferState } from '../types/transfer';

const STORAGE_KEY = 'android_pay_p2p_v1';

export function loadWalletState(): WalletTransferState {
  if (typeof window === 'undefined') return INITIAL_WALLET_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_WALLET_STATE;
    const parsed = JSON.parse(raw) as Partial<WalletTransferState>;
    if (
      typeof parsed.balance !== 'number' ||
      !Array.isArray(parsed.contacts) ||
      !Array.isArray(parsed.transfers)
    ) {
      return INITIAL_WALLET_STATE;
    }
    return {
      ...INITIAL_WALLET_STATE,
      ...parsed,
    };
  } catch {
    return INITIAL_WALLET_STATE;
  }
}

export function saveWalletState(state: WalletTransferState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetWalletState(): WalletTransferState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  return INITIAL_WALLET_STATE;
}
