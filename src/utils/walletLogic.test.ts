import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_WALLET_STATE, SEED_CONTACTS, SEED_TRANSACTIONS } from '../data/seedWallet';
import {
  calculateTransactionSummary,
  executeTransfer,
  filterTransactions,
  searchContacts,
  validateTransfer,
} from './walletLogic';
import type { TransactionFilters } from '../types/wallet';

const DEFAULT_FILTERS: TransactionFilters = {
  search: '',
  category: 'All',
  direction: 'all',
  status: 'all',
  datePreset: 'all',
  customStartDate: '',
  customEndDate: '',
};

test('filterTransactions filters by category and search query', () => {
  const dining = filterTransactions(SEED_TRANSACTIONS, {
    ...DEFAULT_FILTERS,
    category: 'Dining',
  });
  assert.equal(dining.length, 1);
  assert.equal(dining[0].counterparty, 'Tartine Manufactory');

  const elena = filterTransactions(SEED_TRANSACTIONS, {
    ...DEFAULT_FILTERS,
    search: 'elena',
  });
  assert.equal(elena.length, 1);
  assert.equal(elena[0].id, 'tx-1012');
});

test('filterTransactions filters by date presets and custom date range', () => {
  const last7Days = filterTransactions(
    SEED_TRANSACTIONS,
    { ...DEFAULT_FILTERS, datePreset: '7d' },
    '2026-12-16T23:59:59Z'
  );
  assert.ok(last7Days.every((tx) => tx.dateIso >= '2026-12-09T23:59:59Z'));
  assert.ok(last7Days.length >= 6);

  const novOnly = filterTransactions(SEED_TRANSACTIONS, {
    ...DEFAULT_FILTERS,
    datePreset: 'custom',
    customStartDate: '2026-11-01',
    customEndDate: '2026-11-30',
  });
  assert.equal(novOnly.length, 2);
});

test('calculateTransactionSummary excludes failed transactions from totals', () => {
  const summary = calculateTransactionSummary(SEED_TRANSACTIONS);
  assert.equal(summary.count, SEED_TRANSACTIONS.length);
  assert.ok(summary.totalDeposits > 2700);
  assert.ok(summary.totalPayments > 600);
  assert.equal(summary.pendingCount, 1);
});

test('searchContacts matches by name, handle, or email', () => {
  const byName = searchContacts(SEED_CONTACTS, 'Marcus');
  assert.equal(byName.length, 1);
  assert.equal(byName[0].id, 'c-marcus');

  const byHandle = searchContacts(SEED_CONTACTS, '$priyanair');
  assert.equal(byHandle.length, 1);
  assert.equal(byHandle[0].name, 'Priya Nair');
});

test('validateTransfer rejects invalid amounts and missing recipients', () => {
  const missingRecipient = validateTransfer(
    { recipient: null, amountInput: '25.00', note: 'Lunch' },
    500
  );
  assert.equal(missingRecipient.valid, false);
  assert.ok(missingRecipient.errors.recipient);

  const zeroAmount = validateTransfer(
    { recipient: SEED_CONTACTS[0], amountInput: '0', note: '' },
    500
  );
  assert.equal(zeroAmount.valid, false);
  assert.ok(zeroAmount.errors.amount);

  const overBalance = validateTransfer(
    { recipient: SEED_CONTACTS[0], amountInput: '650.00', note: '' },
    500
  );
  assert.equal(overBalance.valid, false);
  assert.ok(overBalance.errors.amount?.includes('Insufficient balance'));

  const valid = validateTransfer(
    { recipient: SEED_CONTACTS[0], amountInput: '125.50', note: 'Dinner split' },
    500
  );
  assert.equal(valid.valid, true);
  assert.equal(valid.parsedAmount, 125.5);
});

test('executeTransfer deducts balance and prepends completed transfer transaction', () => {
  const recipient = SEED_CONTACTS[0];
  const { nextState, createdTransaction } = executeTransfer(INITIAL_WALLET_STATE, {
    recipient,
    amount: 125,
    note: 'Dinner split',
    fundingSource: 'Android Pay Balance',
    nowIso: '2026-12-16T11:00:00Z',
  });

  assert.equal(nextState.balance, 4160.5);
  assert.equal(nextState.transactions.length, INITIAL_WALLET_STATE.transactions.length + 1);
  assert.equal(nextState.transactions[0].id, createdTransaction.id);
  assert.equal(createdTransaction.counterparty, 'Marcus Vance');
  assert.equal(createdTransaction.note, 'Dinner split');
  assert.equal(createdTransaction.status, 'completed');
});
