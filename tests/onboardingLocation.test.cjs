const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

const compiled = ts.transpileModule(
  readFileSync(resolve(__dirname, '../src/services/onboardingLocation.ts'), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;

function loadService(location) {
  const exports = {};
  runInNewContext(compiled, {
    exports,
    setTimeout,
    clearTimeout,
    require(name) {
      if (name === 'expo-location') return location;
      if (name === './matchService/nearbyMatches') return { hasCoordinates: () => true };
      throw new Error(name);
    },
  });
  return exports;
}

function setup(reverseGeocodeAsync) {
  return loadService({ reverseGeocodeAsync }).getLocationName;
}

const point = { latitude: 45.52, longitude: -122.68 };

test('requests foreground access only when needed and allowed', async () => {
  for (const [granted, canAskAgain, expectedPrompts] of [
    [true, true, 0],
    [false, true, 1],
    [false, false, 0],
  ]) {
    let prompts = 0;
    const service = loadService({
      hasServicesEnabledAsync: async () => true,
      getForegroundPermissionsAsync: async () => ({ granted, canAskAgain }),
      requestForegroundPermissionsAsync: async () => {
        prompts++;
        return { granted: true };
      },
      Accuracy: { Balanced: 3 },
      getCurrentPositionAsync: async () => ({ coords: point }),
      reverseGeocodeAsync: async () => [{ city: 'Portland', region: 'OR' }],
    });
    const result = await service.requestSearchLocation(() => true);
    assert.equal(prompts, expectedPrompts);
    if (!granted && !canAskAgain) {
      assert.equal(result, 'settings');
    } else {
      assert.equal(result.type, 'Current');
      assert.equal(await service.getLocationName(result), 'Portland, OR');
    }
  }
});

test('uses the matching point and displays only city and region', async () => {
  let received;
  const lookup = setup(async (coordinates) => {
    received = coordinates;
    return [{ city: 'Portland', region: 'OR', name: '123 Main Street' }];
  });
  assert.equal(await lookup({ ...point, type: 'Current' }), 'Portland, OR');
  assert.deepEqual({ ...received }, point);
});

test('uses an available area name without duplicating it', async () => {
  const lookup = setup(async () => [{ district: 'Seattle', region: 'Seattle' }]);
  assert.equal(await lookup(point), 'Seattle');
});

test('missing place names or offline geocoding allow the GPS fallback', async () => {
  for (const places of [[], [{ name: '123 Main Street' }]]) {
    assert.equal(await setup(async () => places)(point), null);
  }
  const offline = setup(async () => {
    throw new Error('offline');
  });
  assert.equal(await offline(point), null);
});
