import assert from 'node:assert/strict';
import { ReviewUnavailable } from '../src/utils/aiQuestionReview';
import { runAudit } from '../src/utils/auditRunner';
import type { Checkpoint } from '../src/utils/auditCheckpoint';
async function simulate(
  labels: string,
  failure: (label: string, i: number) => string,
  single = false,
  pause = false,
) {
  const waits: number[] = [],
    calls: string[] = [];
  let cp: Checkpoint = {
    scope: 'all',
    cursor: 0,
    findings: [],
    deferred: [],
    queue: [...labels].map((label) => ({ label }) as any),
  };
  const result = await runAudit(cp, {
    single,
    inspect: async (t) => {
      calls.push(t.label);
      const reason = failure(t.label, calls.length);
      if (reason) throw new ReviewUnavailable(reason);
      return t.label === 'b' ? { target: t, reason: 'check' } : null;
    },
    progress: (next) => {
      cp = next;
      assert.equal(cp.queue.length + cp.deferred.length, labels.length);
    },
    stopped: () => pause && waits.length > 0,
    wait: async (ms) => {
      waits.push(ms);
    },
    status: () => {},
  });
  return { result, cp, waits, calls: calls.join('') };
}
async function main() {
  const run = await simulate('abc', (l, i) => (l === 'a' && i < 4 ? 'request timed out' : ''));
  assert.equal(run.calls, 'aaabca');
  assert.deepEqual(run.waits.slice(0, 2), [4000, 12000]);
  assert.ok(run.waits[2] > run.waits[3]);
  assert.equal(run.cp.cursor, 3);
  assert.equal(run.cp.findings.length, 1);
  assert.equal(run.cp.deferred.length, 0);
  const outage = await simulate('abcd', () => 'service (503)');
  assert.equal(outage.calls, 'aaabbbccc');
  assert.equal(outage.cp.deferred.length, 3);
  assert.equal(outage.cp.cursor, 0);
  const quota = await simulate('a', () => 'Studio request limit (429)');
  assert.deepEqual(quota.waits, [60000, 120000]);
  assert.equal(quota.cp.cursor, 0);
  assert.equal((await simulate('ab', () => 'access denied (403)')).calls, 'a');
  assert.equal((await simulate('ab', () => 'network connection failed', true)).calls, 'a');
  assert.equal((await simulate('ab', () => 'network connection failed', false, true)).calls, 'a');
  const failed = await simulate('ab', (l) => (l === 'a' ? 'invalid AI answer' : ''));
  assert.equal(failed.calls, 'aaaba');
  assert.equal(failed.cp.cursor, 1);
  assert.equal(failed.cp.deferred.length, 1);
  console.log('Audit runner checks passed.');
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
