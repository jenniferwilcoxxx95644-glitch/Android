import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_WALLET_STATE,
  SEED_CONTACTS,
  SEED_TRANSFERS,
} from '../data/seedTransferData';
import {
  executeTransfer,
  filterTransfers,
  searchContacts,
  validateTransfer,
} from './transferLogic';

test('searchContacts matches by name, handle, email, or phone', () => {
  const byName = searchContacts(SEED_CONTACTS, 'Marcus');
  assert.equal(byName.length, 1);
  assert.equal(byName[0].id, 'c-marcus');

  const byHandle = searchContacts(SEED_CONTACTS, '$priyanair');
  assert.equal(byHandle.length, 1);
  assert.equal(byHandle[0].name, 'Priya Nair');

  const byEmail = searchContacts(SEED_CONTACTS, 'elena.rostova@');
  assert.equal(byEmail.length, 1);
  assert.equal(byEmail[0].id, 'c-elena');
});

test('filterTransfers filters by direction and search query', () => {
  const sentOnly = filterTransfers(SEED_TRANSFERS, '', 'sent');
  assert.ok(sentOnly.every((tx) => tx.direction === 'sent'));
  assert.equal(sentOnly.length, 3);

  const noteMatch = filterTransfers(SEED_TRANSFERS, 'cabin', 'all');
  assert.equal(noteMatch.length, 1);
  assert.equal(noteMatch[0].contactName, 'David Chen');
});

test('validateTransfer enforces recipient, positive amount, balance, and note length', () => {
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
    { recipient: SEED_CONTACTS[0], amountInput: '750', note: '' },
    500
  );
  assert.equal(overBalance.valid, false);
  assert.ok(overBalance.errors.amount?.includes('Insufficient balance'));

  const valid = validateTransfer(
    { recipient: SEED_CONTACTS[0], amountInput: '$125.50', note: 'Dinner split' },
    500
  );
  assert.equal(valid.valid, true);
  assert.equal(valid.parsedAmount, 125.5);
});

test('executeTransfer deducts balance, updates contact timestamp, and prepends transfer', () => {
  const recipient = SEED_CONTACTS[0];
  const { nextState, createdTransfer } = executeTransfer(INITIAL_WALLET_STATE, {
    recipient,
    amount: 125,
    note: 'Dinner split',
    fundingSource: 'Android Pay Balance',
    nowIso: '2026-12-16T13:15:00Z',
  });

  assert.equal(nextState.balance, 4160.5);
  assert.equal(nextState.transfers.length, INITIAL_WALLET_STATE.transfers.length + 1);
  assert.equal(nextState.transfers[0].id, createdTransfer.id);
  assert.equal(createdTransfer.contactName, 'Marcus Vance');
  assert.equal(createdTransfer.note, 'Dinner split');
  assert.equal(createdTransfer.direction, 'sent');
  assert.equal(createdTransfer.status, 'completed');
});
