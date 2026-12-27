const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve, dirname } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

function load(path, mocks = {}) {
  const file = resolve(__dirname, '../src', path);
  const compiled = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  runInNewContext(compiled, {
    exports,
    Date,
    console: { log() {}, error() {} },
    require(name) {
      if (name in mocks) return mocks[name];
      if (!name.startsWith('.')) throw new Error(`Unexpected dependency ${name}`);
      const target = resolve(dirname(file), name) + '.ts';
      return load(target, mocks);
    },
  });
  return exports;
}
const map = load('data/playMap.ts');
const now = new Date(2026, 9, 26, 12).getTime();
const center = { latitude: 45.52, longitude: -122.68 };
const court = {
  id: 'venue',
  name: 'A long court name '.repeat(20),
  courtLocation: center,
  sports: ['tennis'],
  amenities: ['Lights'],
  distanceMiles: 999,
};
const game = (id, extra = {}) => ({
  id,
  matchName: id,
  matchCourtLocation: court,
  startsAt: { toMillis: () => now + 3600000 },
  skillLevel: 'intermediate',
  sport: 'tennis',
  members: [],
  playersNeeded: 1,
  userId: 'host',
  ...extra,
});
const ids = (results) => Array.from(results, (item) => item.id);

test('shared results recalculate distance, retain full/joined games, and reject past or unmappable games', () => {
  const results = map.selectPlayMapResults(
    [court, { ...court, id: 'invalid', courtLocation: { latitude: NaN, longitude: 0 } }],
    [
      game('open'),
      game('full', { playersNeeded: 0 }),
      game('joined', { members: ['viewer'] }),
      game('past', { startsAt: { toMillis: () => now - 1 } }),
      game('bad-time', { startsAt: null }),
      game('no-location', { matchCourtLocation: { name: 'Unmapped' } }),
    ],
    center,
    map.DEFAULT_FILTERS,
    now,
  );
  assert.deepEqual(ids(results), ['court:venue', 'game:full', 'game:joined', 'game:open']);
  assert.ok(results.every((item) => item.distance === 0));
  assert.equal(court.distanceMiles, 999);
});

test('Join shows only games the viewer can join and respects existing sport filters', () => {
  const results = map.selectPlayMapResults(
    [court],
    [
      game('open'),
      game('hosted', { userId: 'viewer' }),
      game('joined', { members: ['viewer'] }),
      game('full', { playersNeeded: 0 }),
      game('invalid', { playersNeeded: -1 }),
      game('past', { startsAt: { toMillis: () => now - 1 } }),
      game('pickleball', { sport: 'pickleball' }),
    ],
    center,
    { ...map.DEFAULT_FILTERS, sport: 'tennis', openOnly: true },
    now,
    'viewer',
  );
  assert.deepEqual(ids(results), ['game:open']);
});

test('sport filtering never invents a court sport; skill and time only filter games', () => {
  const courts = [
    court,
    { ...court, id: 'unknown', sports: undefined },
    { ...court, id: 'both', sports: ['tennis', 'pickleball'] },
  ];
  const games = [
    game('intermediate'),
    game('all-levels', { skillLevel: 'any' }),
    game('beginner', { skillLevel: 'beginner' }),
    game('pickleball', { sport: 'pickleball' }),
    game('tomorrow', { startsAt: { toMillis: () => now + 86400000 } }),
  ];
  const filtered = map.selectPlayMapResults(
    courts,
    games,
    center,
    { ...map.DEFAULT_FILTERS, sport: 'tennis', skill: 'intermediate', time: 'today' },
    now,
  );
  assert.deepEqual(ids(filtered), [
    'court:both',
    'court:venue',
    'game:all-levels',
    'game:intermediate',
  ]);
  assert.equal(map.selectPlayMapResults(courts, [], center, map.DEFAULT_FILTERS, now).length, 3);
});

test('Find Matches retains distant courts while applying evening and week filters', () => {
  const far = { ...court, id: 'far', courtLocation: { latitude: 46.52, longitude: -122.68 } };
  const evening = game('evening', {
    startsAt: { toMillis: () => new Date(2026, 9, 26, 18).getTime() },
  });
  assert.deepEqual(
    ids(
      map.selectPlayMapResults(
        [court, far],
        [game('day'), evening],
        center,
        { ...map.DEFAULT_FILTERS, time: 'evening' },
        now,
      ),
    ),
    ['court:venue', 'game:evening', 'court:far'],
  );
  assert.equal(map.timeMatches(now + 8 * 86400000, 'week', now), false);
  assert.equal(map.timeMatches(now + 7 * 86400000, 'week', now), true);
});

test('all join states have a deterministic precedence and malformed capacity is unavailable', () => {
  assert.equal(map.gameStatus(game('x'), 'viewer', now), 'open');
  assert.equal(map.gameStatus(game('x', { playersNeeded: 0 }), 'viewer', now), 'full');
  assert.equal(
    map.gameStatus(game('x', { members: ['viewer'], playersNeeded: 0 }), 'viewer', now),
    'joined',
  );
  assert.equal(map.gameStatus(game('x'), 'host', now), 'hosting');
  assert.equal(map.gameStatus(game('x', { playersNeeded: -1 }), 'viewer', now), 'unavailable');
  assert.equal(map.gameStatus(game('x'), 'viewer', now + 3600001), 'unavailable');
});

test('dense markers preserve every result and adjacent bins group overlapping markers', () => {
  const results = map.selectPlayMapResults(
    [court],
    Array.from({ length: 500 }, (_, i) => game(String(i))),
    center,
    map.DEFAULT_FILTERS,
    now,
  );
  for (const width of [320, 375, 430]) {
    const groups = map.groupMapMarkers(
      results,
      { ...center, latitudeDelta: 0.2, longitudeDelta: 0.2 },
      width,
      500,
    );
    assert.equal(groups.length, 1);
    assert.equal(groups[0].items.length, 501);
  }
  const adjacent = [
    results[0],
    { ...results[0], id: 'edge', coordinate: { ...center, longitude: center.longitude + 0.001 } },
  ];
  assert.equal(
    map.groupMapMarkers(adjacent, { ...center, latitudeDelta: 0.1, longitudeDelta: 0.1 }, 335, 500)
      .length,
    1,
  );
});

test('clusters split on zoom and handle the date line', () => {
  const results = map.selectPlayMapResults(
    [
      court,
      { ...court, id: 'next', courtLocation: { ...center, longitude: center.longitude + 0.01 } },
    ],
    [],
    center,
    map.DEFAULT_FILTERS,
    now,
  );
  assert.equal(
    map.groupMapMarkers(results, { ...center, latitudeDelta: 0.2, longitudeDelta: 0.2 }, 320, 500)
      .length,
    1,
  );
  assert.equal(
    map.groupMapMarkers(results, { ...center, latitudeDelta: 0.04, longitudeDelta: 0.04 }, 320, 500)
      .length,
    2,
  );
  assert.ok(Math.abs(map.longitudeDifference(-179.99, 179.99)) < 0.03);
});

test('manual coordinate search validates latitude and longitude including zero', () => {
  assert.equal(JSON.stringify(map.parseManualCoordinate('0, 0')), '{"latitude":0,"longitude":0}');
  assert.equal(map.parseManualCoordinate('91, 0'), null);
  assert.equal(map.parseManualCoordinate('45, -181'), null);
  assert.equal(map.parseManualCoordinate('45, -122 trailing'), null);
});

test('manual search uses saved courts and coordinates without requesting location or invoking geocoding', async () => {
  let remoteCalls = 0;
  const provider = {
    search: async () => {
      remoteCalls++;
      return [{ ...center, label: 'Remote place' }];
    },
  };
  const service = load('services/playMapService.ts', {
    'expo-location': {},
    'react-native': { Platform: { OS: 'android' } },
  });
  assert.equal(
    (await service.searchPlayMapPlaces('long court', [court], provider))[0].label,
    court.name,
  );
  assert.equal((await service.searchPlayMapPlaces('0, 0', [], provider))[0].latitude, 0);
  assert.equal(remoteCalls, 0);
  assert.equal(
    (await service.searchPlayMapPlaces('Another city', [], provider))[0].label,
    'Remote place',
  );
  assert.equal(remoteCalls, 1);
  assert.equal((await service.searchPlayMapPlaces('Unknown', [])).length, 0);
});

function joinService(initial, currentUser = 'viewer') {
  let record = initial && { ...game('match'), ...initial, members: [...(initial.members ?? [])] };
  let joined = 0;
  let writes = 0;
  let queue = Promise.resolve();
  const service = load('services/matchService/matchService.ts', {
    '../firebase': { Database: {} },
    '../authService': {
      authService: { getCurrentUser: () => (currentUser ? { uid: currentUser } : null) },
    },
    '../errorService': {
      SwingBadRequestError: Error,
      SwingNotFoundError: Error,
      SwingError: { parse: (error) => error },
    },
    'firebase/firestore': {
      Timestamp: { now: () => ({ valueOf: () => now }) },
      doc: (_, collection, id) => ({ collection, id }),
      increment: (value) => value,
      arrayUnion: (value) => value,
      runTransaction: (_, callback) => {
        const attempt = queue.then(() =>
          callback({
            get: async () => ({ exists: () => !!record, data: () => record }),
            update: (ref, update) => {
              writes++;
              if (ref.collection === 'Matches') {
                record.members.push(update.members);
                record.playersNeeded += update.playersNeeded;
              } else joined += update['profile.matchActivity.joined'];
            },
          }),
        );
        queue = attempt.catch(() => {});
        return attempt;
      },
    },
  }).matchService;
  // Firestore Timestamp supports valueOf; preserve it in our fixture too.
  if (record) record.startsAt = { toMillis: () => now + 3600000, valueOf: () => now + 3600000 };
  return { service, state: () => ({ record, joined, writes }) };
}

test('dashboard and onboarding include only matches within 50 miles of the selected center', async () => {
  const { selectNearbyMatches } = load('services/matchService/nearbyMatches.ts');
  const { service } = joinService(null, null);
  const portland = { type: 'Manual', ...load('constants.ts').default.PORTLAND_CENTER };
  const current = {
    type: 'Current',
    label: 'Current location',
    latitude: 47.6,
    longitude: -122.33,
  };
  const preferences = {
    selectedSport: 'Tennis',
    skillLevel: 'Intermediate',
    playStyles: ['Singles'],
  };
  const at = (id, center, miles) =>
    game(id, {
      gameType: 'Singles',
      startsAt: { toMillis: () => Date.now() + 3600000 },
      matchCourtLocation: {
        distanceMiles: 1,
        courtLocation: {
          latitude: center.latitude + (miles / 3958.8) * (180 / Math.PI),
          longitude: center.longitude,
        },
      },
    });
  for (const [searchCriteria, other] of [
    [current, portland],
    [portland, current],
  ]) {
    const search = () => service.findOnboardingMatches({ ...preferences, searchCriteria });
    const games = [at('other center', other, 0), at('outside', searchCriteria, 50.001)];
    service.getDiscoverableMatches = async () => games;
    const dashboard = () => ids(selectNearbyMatches(games, searchCriteria, 'viewer').slice(0, 3));
    assert.deepEqual(dashboard(), []);
    assert.deepEqual(ids(await search()), []);
    games.push(at('boundary', searchCriteria, 50), at('inside', searchCriteria, 49.999));
    assert.deepEqual(dashboard(), ['inside', 'boundary']);
    assert.deepEqual(ids(await search()), ['inside', 'boundary']);
  }
});

test('duplicate concurrent joins consume one spot and increment membership once', async () => {
  const { service, state } = joinService({ playersNeeded: 2 });
  const attempts = await Promise.allSettled([
    service.joinMatch('viewer', 'match'),
    service.joinMatch('viewer', 'match'),
  ]);
  assert.equal(attempts.filter((attempt) => attempt.status === 'fulfilled').length, 1);
  assert.equal(state().record.playersNeeded, 1);
  assert.equal(state().record.members.length, 1);
  assert.equal(state().joined, 1);
});

test('full, removed, unauthenticated and invalid-capacity games cannot be joined', async () => {
  for (const [initial, user] of [
    [{ playersNeeded: 0 }, 'viewer'],
    [null, 'viewer'],
    [{ playersNeeded: -1 }, 'viewer'],
    [{ playersNeeded: NaN }, 'viewer'],
    [{ playersNeeded: 1 }, null],
  ]) {
    const { service, state } = joinService(initial, user);
    await assert.rejects(service.joinMatch('viewer', 'match'));
    assert.equal(state().writes, 0);
  }
});

function createCourtPicker(requestSearchLocation) {
  return load('services/createMatchCourts.ts', {
    './onboardingLocation': { requestSearchLocation },
  });
}

test('Create Match keeps courts up to 50 miles away, sorted by unrounded distance', () => {
  const { nearbyCreationCourts } = createCourtPicker();
  const origin = { latitude: 0, longitude: 0 };
  const north = (miles) => ({ latitude: (miles / 3958.8) * (180 / Math.PI), longitude: 0 });
  const courts = [
    { id: 'outside', name: 'A', courtLocation: north(50.001), distanceMiles: 0 },
    { id: 'boundary', name: 'B', courtLocation: north(50), distanceMiles: 999 },
    { id: 'inside', name: 'C', ...north(49.999) },
    { id: 'invalid', name: 'D', latitude: 91, longitude: 0 },
    { id: 'missing', name: 'E', distanceMiles: 1 },
    { id: 'closest', name: 'F', courtLocation: origin },
  ];
  assert.deepEqual(ids(nearbyCreationCourts(courts, origin)), ['closest', 'inside', 'boundary']);
  assert.equal(nearbyCreationCourts(courts, center).length, 0);
  assert.equal(courts[1].distanceMiles, 999);
});

test('Create Match honors Portland without using GPS and filters from the selected point only', async () => {
  const portland = load('constants.ts').default.PORTLAND_CENTER;
  const signal = new AbortController().signal;
  const seattle = { latitude: 47.61, longitude: -122.33 };
  let lookups = 0;
  const { resolveCourtCenter, nearbyCreationCourts } = createCourtPicker(async () => {
    lookups++;
    return seattle;
  });
  const venues = [court, { id: 'seattle', name: 'Seattle', courtLocation: seattle }];
  const city = await resolveCourtCenter(portland, signal);
  assert.equal(lookups, 0);
  assert.deepEqual(ids(nearbyCreationCourts(venues, city)), ['venue']);
  const current = await resolveCourtCenter({ ...center, label: 'Current location' }, signal);
  assert.equal(lookups, 1);
  assert.deepEqual(ids(nearbyCreationCourts(venues, current)), ['seattle']);
});

test('Create Match falls back to saved coordinates or Portland when GPS is unavailable', async () => {
  const signal = new AbortController().signal;
  const saved = { latitude: 47.61, longitude: -122.33, label: 'Current location' };
  const denied = createCourtPicker(async () => 'blocked');
  const unavailable = createCourtPicker(async () => {
    throw new Error('timeout');
  });
  assert.equal((await denied.resolveCourtCenter(saved, signal)).latitude, saved.latitude);
  assert.equal((await unavailable.resolveCourtCenter(null, signal)).label, 'Portland, OR');
});
