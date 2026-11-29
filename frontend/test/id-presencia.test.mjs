import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

test('la presencia genera UUID distintos sin crypto.randomUUID en HTTP local', () => {
  const source = readFileSync(new URL('../src/app/core/id-presencia.ts', import.meta.url), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
  } }).outputText;
  const context = { exports: {}, crypto: {
    getRandomValues: values => webcrypto.getRandomValues(values),
  } };
  runInNewContext(js, context);
  const ids = Array.from({ length: 1000 }, () => context.exports.crearIdPresencia());
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
