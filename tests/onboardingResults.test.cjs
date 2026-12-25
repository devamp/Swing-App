const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { dirname, resolve } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

const source = resolve(__dirname, '../src/navigation/screens/onboarding/onboardingResults.ts');
function load(file) {
  const compiled = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  runInNewContext(compiled, {
    exports,
    require: (name) => load(resolve(dirname(file), name + '.ts')),
  });
  return exports;
}
const { getVisibleMatches, getMatchDistance, toPlayerDetails } = load(source);

test('onboarding previews up to three matches in search order', () => {
  const matches = [{ id: 'b' }, { id: 'a' }, { id: 'd' }, { id: 'c' }];
  for (const count of [0, 1, 2, 3, 4]) {
    const visible = getVisibleMatches(matches.slice(0, count));
    assert.deepEqual(visible, matches.slice(0, Math.min(count, 3)));
  }
});

test('manual search hides city-center mileage even when it is available', () => {
  const match = { matchCourtLocation: { distanceMiles: 2.34 } };
  assert.equal(getMatchDistance(match, { type: 'Manual' }), undefined);
  assert.equal(getMatchDistance(match, { type: 'Current' }), '2.3 mi away');
});

test('current-location search distinguishes zero distance from missing or invalid data', () => {
  const label = (distanceMiles) =>
    getMatchDistance({ matchCourtLocation: { distanceMiles } }, { type: 'Current' });
  assert.equal(label(0), '0.0 mi away');
  for (const distance of [undefined, null, NaN, Infinity, -1]) {
    assert.equal(label(distance), undefined);
  }
});

const court = { latitude: 45.52, longitude: -122.68 };
const match = {
  id: 'game',
  matchName: '  Friday doubles  ',
  hostName: 'Robin',
  userId: 'host',
  sport: 'tennis',
  gameType: 'Doubles',
  playersNeeded: 2,
  skillLevel: 'intermediate',
  matchCourtLocation: { name: 'Irving Park', courtType: 'public_outdoor' },
  startsAt: { toDate: () => new Date(2027, 0, 8, 16, 30) },
};

test('details count the host once, keep open spots separate and pass only the host rating', () => {
  const { matchDetails: details } = toPlayerDetails(
    {
      ...match,
      members: ['guest', 'host', 'guest'],
      ratings: {
        guest: { name: 'Guest', system: 'UTR', value: 9 },
        host: { name: 'Robin', system: 'USTA', value: 4 },
      },
    },
    court,
    '1.5 mi away',
  );
  assert.equal(details.locationName, 'Irving Park');
  assert.equal(details.matchName, 'Friday doubles');
  assert.equal(details.hostRating, 'USTA 4.0');
  assert.equal(details.playersJoined, 2);
  assert.equal(details.playersNeeded, 2);
  assert.equal(details.skillLevel, 'Intermediate');
  assert.equal(details.gameType, 'Doubles');
  assert.equal(details.distance, '1.5 mi away');
  assert.equal(details.latitude, court.latitude);
  assert.equal(details.longitude, court.longitude);
  assert.ok(details.playDate && details.playTime);
  assert.ok(!('members' in details) && !('ratings' in details));
});

test('blank and automatic titles use the court name and a host alone counts as joined', () => {
  for (const matchName of [undefined, '  ', "Robin's Match"]) {
    const { matchDetails } = toPlayerDetails({ ...match, matchName }, court);
    assert.equal(matchDetails.locationName, 'Irving Park');
    assert.equal(matchDetails.matchName, undefined);
    assert.equal(matchDetails.playersJoined, 1);
    assert.equal(matchDetails.hostRating, undefined);
  }
});

test('open play only displays a shared rating for the correct sport and host', () => {
  const game = { ...match, sport: 'pickleball', skillLevel: 'any', gameType: 'Open Play' };
  const rating = { name: 'Robin', system: 'DUPR', value: 3.5 };
  const details = (ratings) => toPlayerDetails({ ...game, ratings }, court).matchDetails;
  assert.equal(details({ guest: rating }).hostRating, undefined);
  assert.equal(details({ host: { ...rating, system: 'USTA' } }).hostRating, undefined);
  assert.equal(details({ host: rating }).hostRating, 'DUPR 3.500');
  assert.equal(details().gameType, 'Open Play');
  assert.equal(details().skillLevel, 'All levels');
});
