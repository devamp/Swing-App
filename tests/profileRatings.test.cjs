const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

function load(path, dependencies = {}) {
  const exports = {};
  const { outputText } = ts.transpileModule(
    readFileSync(resolve(__dirname, '../src', path + '.ts'), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
  );
  runInNewContext(outputText, { exports, require: (name) => dependencies[name] });
  return exports;
}

const prefs = 'navigation/screens/onboarding/onboardingPreferences';
const ratings = load('services/ratings', { ['../' + prefs]: load(prefs) });
const saved = { ustaRating: 3.5, duprRating: 4.125 };
const both = { Tennis: 'Intermediate', Pickleball: 'Advanced' };
const drafts = { USTA: '3.5', UTR: '', DUPR: '4.125' };
const edit = (values, tennis = 'USTA', sports = both) =>
  ratings.profileRatingChanges(saved, { ...drafts, ...values }, tennis, sports);

test('unchanged, optional and inactive fields are omitted from profile updates', () => {
  assert.deepEqual({ ...edit({}).changes }, {});
  assert.deepEqual({ ...edit({ DUPR: '' }, 'USTA', { Tennis: 'Beginner' }).changes }, {});
  const empty = ratings.profileRatingChanges(
    undefined,
    { USTA: '', UTR: '', DUPR: '' },
    'USTA',
    both,
  );
  assert.equal(empty.invalidTennis || empty.invalidPickleball, false);
  assert.deepEqual({ ...empty.changes }, {});
});

test('switching tennis systems requires a replacement and preserves pickleball', () => {
  assert.equal(edit({}, 'UTR').invalidTennis, true);
  assert.deepEqual({ ...edit({ UTR: '8.25' }, 'UTR').changes }, { UTR: 8.25, USTA: null });
  const reverse = ratings.profileRatingChanges(
    { utrRating: 8.25 },
    { ...drafts, DUPR: '' },
    'USTA',
    both,
  );
  assert.deepEqual({ ...reverse.changes }, { USTA: 3.5, UTR: null });
});

test('validates ranges and precision and supports explicit removal', () => {
  const bad = edit({ USTA: '3.75', DUPR: '8.001' });
  assert.equal(bad.invalidTennis && bad.invalidPickleball, true);
  assert.equal(edit({ UTR: '4.123' }, 'UTR').invalidTennis, true);
  assert.deepEqual({ ...edit({ USTA: '', DUPR: ' ' }).changes }, { USTA: null, DUPR: null });
});

test('saves both ratings with the profile in one merged write, and rejects invalid updates', async () => {
  const writes = [];
  const { userService } = load('services/userService', {
    './ratings': ratings,
    './firebase': { Auth: { currentUser: { uid: 'me' } } },
    './errorService': { SwingBadRequestError: Error },
    'firebase/firestore': {
      doc: (_, collection, uid) => collection + '/' + uid,
      serverTimestamp: () => 'now',
      deleteField: () => 'delete',
      setDoc: (...args) => writes.push(args),
    },
  });
  const profile = { displayName: 'Sam', sports: both };
  await userService.updateProfile('me', profile, edit({ USTA: '4.0', DUPR: '4,375' }).changes);
  await assert.rejects(userService.updateProfile('me', profile, { DUPR: 20 }));
  await assert.rejects(userService.updateProfile('other', profile, { DUPR: 4 }));
  assert.equal(writes.length, 1);
  const [path, data, options] = writes[0];
  assert.equal(path, 'Users/me');
  assert.equal(options.merge, true);
  assert.deepEqual(
    { ...data.onboardingPreferences },
    { ustaRating: 4, utrRating: 'delete', duprRating: 4.375 },
  );
  assert.deepEqual({ ...data.profile }, { sports: both });
});
