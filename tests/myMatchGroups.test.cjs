const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

const compiled = ts.transpileModule(
  readFileSync(resolve(__dirname, '../src/data/myMatches.ts'), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;
const handlers = {};
runInNewContext(compiled, { exports: handlers });
const { groupMyMatches } = handlers;

function match(id, userId, members, time) {
  return { id, userId, members, startsAt: { toMillis: () => time } };
}

function ids(items) {
  return Array.from(items, (item) => item.match.id);
}

test('each section shows only future matches for the viewer, with host taking priority', () => {
  const records = [
    match('past', 'viewer', [], 10),
    match('started', 'other', ['viewer'], 20),
    match('host', 'viewer', ['viewer'], 30),
    match('other', 'other', [], 40),
    match('guest', 'other', ['viewer'], 50),
    match('solo', 'viewer', undefined, 60),
  ];
  const groups = groupMyMatches(records, 'viewer', 20);
  assert.deepEqual(ids(groups.upcoming), ['host', 'guest', 'solo']);
  assert.deepEqual(ids(groups.hosted), ['host', 'solo']);
  assert.equal(groups.upcoming[1].role, 'joined');
  assert.deepEqual(ids(groupMyMatches(records, 'viewer', 60).upcoming), []);
  assert.deepEqual(ids(groupMyMatches(records, undefined, 0).upcoming), []);
});

test('the past record counts each relevant match once at its start, prioritizing the host role', () => {
  const records = [
    match('other', 'other', [], 10),
    match('host', 'viewer', ['viewer'], 15),
    match('guest', 'other', ['viewer', 'viewer'], 20),
    match('solo', 'viewer', undefined, 30),
  ];
  const counts = (userId, now) => ({ ...groupMyMatches(records, userId, now).pastRecord });
  assert.deepEqual(counts('viewer', 19), { hosted: 1, joined: 0 });
  assert.deepEqual(counts('viewer', 20), { hosted: 1, joined: 1 });
  assert.deepEqual(counts('viewer', 30), { hosted: 2, joined: 1 });
  assert.deepEqual(counts(undefined, 30), { hosted: 0, joined: 0 });
});

test('player names are available locally and each player appears once, host first', () => {
  const record = match('game', 'host', ['viewer', 'host', 'viewer', 'member', 'guest'], 10);
  record.hostName = ' Host ';
  record.ratings = { member: { name: ' Rated ' } };
  const { upcoming } = groupMyMatches([record], 'viewer', 0, ' Viewer ');
  assert.deepEqual(
    Array.from(upcoming[0].players, (player) => player.name),
    ['Host', 'Viewer', 'Rated', 'Player'],
  );
});
