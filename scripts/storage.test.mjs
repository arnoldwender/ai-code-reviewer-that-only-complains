import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../src/utils/storage.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});

const moduleObj = { exports: {} };
const sandbox = {
  module: moduleObj,
  exports: moduleObj.exports,
  localStorage: {
    getItem: () => null,
    setItem: () => {},
  },
};
vm.runInNewContext(outputText, sandbox);

const { parseStringArray, parseNonNegativeInt } = sandbox.module.exports;

test('parseStringArray filters invalid and duplicated storage values', () => {
  assert.deepEqual([...parseStringArray(null)], []);
  assert.deepEqual([...parseStringArray('{broken')], []);
  assert.deepEqual([...parseStringArray('{"a":1}')], []);
  assert.deepEqual(
    [...parseStringArray(JSON.stringify(['first-review', 123, '', 'first-review', 'brutal']))],
    ['first-review', 'brutal']
  );
});

test('parseNonNegativeInt rejects malformed and negative numbers', () => {
  assert.equal(parseNonNegativeInt(null), 0);
  assert.equal(parseNonNegativeInt('not-a-number'), 0);
  assert.equal(parseNonNegativeInt('-15'), 0);
  assert.equal(parseNonNegativeInt('19'), 19);
});
