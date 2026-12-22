import assert from 'node:assert/strict';
import { enumerateTargets, planAuditPatch } from '../src/utils/auditTargets';
import {
  loadCheckpoint,
  saveCheckpoint,
  clearCheckpoint,
  reconcileCheckpoint,
  type Checkpoint,
} from '../src/utils/auditCheckpoint';
let stored: string | null = null,
  full = false;
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: () => stored,
    setItem: (_: string, v: string) => {
      if (full) throw Error('Quota');
      stored = v;
    },
    removeItem: () => {
      stored = null;
    },
  },
});
const task = { taskType: 'daily-life', questions: [{ answer: 0 }] };
const [first, second] = enumerateTargets('mock_exam_sets', 'm', {
  modules: { stageA: { dailyLife: task }, stageB: { dailyLife: task } },
});
const [third] = enumerateTargets('coach_questions', 'q', { content: task });
const [last] = enumerateTargets('questions', 'q', { content: task });
const patch = planAuditPatch(first, { ...task, questions: [{ answer: 1 }] });
const cp: Checkpoint = {
  scope: 'all',
  queue: [first, second, last],
  cursor: 2,
  findings: [{ target: first, reason: 'Check', patch }],
  deferred: [third],
};
assert.equal(loadCheckpoint(), null);
assert(saveCheckpoint(cp));
assert.deepEqual(loadCheckpoint(), cp);
full = true;
assert(!saveCheckpoint({ ...cp, cursor: 3 }));
assert.deepEqual(loadCheckpoint(), cp);
full = false;
assert(
  !saveCheckpoint({
    ...cp,
    queue: [...cp.queue, { ...last, path: 'questions/secret', content: { apiKey: 'excluded' } }],
  }),
);
const reordered = { ...first, content: { questions: task.questions, taskType: task.taskType } };
const changed = { ...second, content: { ...task, questions: [{ answer: 2 }] } };
const added = { ...last, path: 'questions/new' };
const result = reconcileCheckpoint(loadCheckpoint()!, [last, changed, added, third, reordered]);
assert.equal(result.cursor, 1);
assert.deepEqual(result.queue, [reordered, changed, last, added]);
assert.equal(result.findings[0].target, reordered);
assert.deepEqual(result.deferred, [third]);
assert(saveCheckpoint(result));
const again = reconcileCheckpoint(loadCheckpoint()!, [
  { ...first, protected: true },
  added,
  { ...third, protected: true },
]);
assert.equal(again.cursor, 0);
assert.deepEqual(again.deferred, []);
assert.deepEqual(again.findings, []);
assert.equal(again.queue.length, 3);
stored = stored!.replace('modules.stageA.dailyLife.questions', 'unrelated');
assert.equal(loadCheckpoint(), null);
stored = '{';
assert.equal(loadCheckpoint(), null);
clearCheckpoint();
assert.equal(stored, null);
console.log('Checkpoint round-trip, deferred tasks, tampering, quota and reconciliation passed');
