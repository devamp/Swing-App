const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const { QueryClient } = require('@tanstack/react-query');
const ts = require('typescript');

const compiled = ts.transpileModule(
  readFileSync(resolve(__dirname, '../src/hooks/useHomeHero.ts'), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;

function launch(storage, random = () => 0) {
  const client = new QueryClient();
  const exports = {};
  runInNewContext(compiled, {
    exports,
    Math: { floor: Math.floor, random },
    require(name) {
      if (name === '@react-native-async-storage/async-storage')
        return { __esModule: true, default: storage };
      if (name === '@tanstack/react-query') {
        return {
          useQuery: (options) => ({
            data: options.enabled ? client.fetchQuery(options) : undefined,
          }),
        };
      }
      throw new Error(name);
    },
  });
  return exports.useHomeHero;
}

function device() {
  const values = new Map();
  return {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => values.set(key, value),
  };
}

test('concurrent renders and remounts share a selection per signed-in account', async () => {
  const storage = device();
  let rolls = 0;
  const hero = launch(storage, () => rolls++ / 4);
  assert.equal(hero(undefined), undefined);
  assert.deepEqual(await Promise.all([hero('a'), hero('a')]), ['play', 'play']);
  assert.equal(await hero('b'), 'explore');
  assert.equal(await hero('a'), 'play');
  assert.equal(rolls, 2);
});

test('a fresh launch can pick every hero except the last one shown to that user', async () => {
  const heroes = ['play', 'explore', 'create', 'join'];
  for (const [index, previous] of heroes.entries()) {
    const alternatives = heroes.filter((id) => id !== previous);
    for (const [i, expected] of alternatives.entries()) {
      const storage = device();
      assert.equal(await launch(storage, () => index / 4)('a'), previous);
      const hero = launch(storage, () => i / 3);
      assert.equal(await hero('a'), expected);
      assert.equal(await hero('b'), heroes[Math.floor((i / 3) * 4)]);
    }
  }
});

test('unavailable storage still allows a stable hero for this launch', async () => {
  const fail = async () => {
    throw new Error('Storage unavailable');
  };
  const hero = launch({ getItem: fail, setItem: fail }, () => 0.99);
  assert.equal(await hero('a'), 'join');
  assert.equal(await hero('a'), 'join');
});
