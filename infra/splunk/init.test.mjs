import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'hrms-splunk-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const script = join(dir, 'init.mjs');
  copyFileSync(new URL('init.mjs', import.meta.url), script);
  return () => {
    const log = execFileSync(process.execPath, [script], { encoding: 'utf8' });
    const { splunk } = JSON.parse(readFileSync(join(dir, '.env.defaults.json'), 'utf8'));
    assert.ok(!log.includes(splunk.password) && !log.includes(splunk.hec.token));
    return splunk;
  };
}

test('fresh installations generate distinct, complex passwords without a shared prefix', t => {
  const samples = Array.from({ length: 5 }, () => fixture(t)().password);
  for (const value of samples) {
    assert.equal(value.length, 40);
    for (const pattern of [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/]) {
      assert.ok(pattern.test(value));
    }
  }
  assert.equal(new Set(samples).size, samples.length);
  assert.ok(new Set(samples.map(value => value.slice(0, 4))).size > 1);
});

test('restarting preserves both existing credentials', t => {
  const init = fixture(t);
  const first = init();
  const second = init();
  assert.ok(first.password === second.password);
  assert.ok(first.hec.token === second.hec.token);
});
