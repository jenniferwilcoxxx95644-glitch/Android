import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const indexesPath = path.resolve(process.cwd(), 'firestore.indexes.json');

const rulesText = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));
const indexes = JSON.parse(fs.readFileSync(indexesPath, 'utf8'));

test('firestore.rules includes default-deny safety net and rules_version 2', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write:\s*if false;\s*\}/);
});

test('firestore.rules isolates /users and forbids blanket user listing', () => {
  assert.match(rulesText, /match \/users\/\{userId\}/);
  assert.match(rulesText, /allow get:\s*if isValidId\(userId\) && isOwner\(userId\)/);
  assert.match(rulesText, /allow list:\s*if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
});

test('firestore.rules enforces blueprint schema keys, bounds, and terminal state locking', () => {
  assert.match(rulesText, /function isValidUserWallet\(data, userId\)/);
  assert.match(rulesText, /function isValidWalletContact\(data, userId\)/);
  assert.match(rulesText, /function isValidPeerTransfer\(data, userId\)/);
  assert.match(rulesText, /existing\(\)\.status != 'completed'/);
  assert.match(rulesText, /data\.amount > 0\s*&&\s*data\.amount <= 10000/);
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /existsAfter\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\/contacts\/\$\(incoming\(\)\.contactId\)\)/);
});

test('firestore.rules enforces list query ownerId checks on subcollections', () => {
  const ownerListMatches = rulesText.match(/allow list: if isValidId\(userId\) && isOwner\(userId\) && resource\.data\.ownerId == request\.auth\.uid;/g);
  assert.equal(ownerListMatches?.length, 2);
});

test('firebase-blueprint.json and firestore.indexes.json define all collections and composite indexes', () => {
  assert.ok(blueprint.firestore['/users/{userId}']);
  assert.ok(blueprint.firestore['/users/{userId}/contacts/{contactId}']);
  assert.ok(blueprint.firestore['/users/{userId}/transfers/{transferId}']);

  assert.ok(Array.isArray(indexes.indexes));
  assert.ok(
    indexes.indexes.some(
      (idx: { collectionGroup: string; fields: Array<{ fieldPath: string }> }) =>
        idx.collectionGroup === 'transfers' &&
        idx.fields.some((f) => f.fieldPath === 'direction') &&
        idx.fields.some((f) => f.fieldPath === 'dateIso')
    )
  );
  assert.ok(
    indexes.indexes.some(
      (idx: { collectionGroup: string; fields: Array<{ fieldPath: string }> }) =>
        idx.collectionGroup === 'contacts' &&
        idx.fields.some((f) => f.fieldPath === 'isFavorite') &&
        idx.fields.some((f) => f.fieldPath === 'name')
    )
  );
});
