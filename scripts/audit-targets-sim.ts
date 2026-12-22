import assert from 'node:assert/strict';
import { assertUnchanged, enumerateTargets, planAuditPatch, verifyPatch } from '../src/utils/auditTargets';

const payload = { taskType: 'daily-life', questions: [{ answer: 1, why: 'old' }], title: 'Campus' };
const corrected = { ...payload, questions: [{ answer: 0, why: 'new' }] };
for (const bank of ['questions', 'coach_questions'] as const) {
  const row = { ...payload, content: payload };
  const [target] = enumerateTargets(bank, 'abc', row);
  const patch = planAuditPatch(target, corrected);
  assert.deepEqual(patch, { 'content.questions': corrected.questions, questions: corrected.questions });
  assertUnchanged(target, { ...row, useCount: 99 });
  assert.throws(() => assertUnchanged(target, { ...row, deleted: true }));
  assert.throws(() => assertUnchanged(target, { ...row, isEdited: true }));
  assert.throws(() => assertUnchanged(target, { ...row, content: corrected }));
  assert.throws(() => assertUnchanged(target, { ...row, questions: [] }));
  assert.throws(() => planAuditPatch(target, { ...corrected, createdBy: 'other' }));
  assert.throws(() =>
    planAuditPatch(enumerateTargets(bank, 'abc', { ...row, isManualDevEdit: true })[0], corrected),
  );
  assert(!verifyPatch(row, patch));
  assert(!verifyPatch({ ...row, content: corrected }, patch));
  assert(verifyPatch({ ...corrected, content: corrected }, patch));
  const [flat] = enumerateTargets(bank, 'abc', payload);
  assert.deepEqual(planAuditPatch(flat, corrected), { questions: corrected.questions });
}
const modules = { readingModule1: { dailyLife: payload }, readingModule2Easy: { dailyLife: payload } };
const [first, second] = enumerateTargets('mock_exam_sets', 'xyz', { modules });
const changes = planAuditPatch(first, corrected);
assert.deepEqual(changes, { 'modules.readingModule1.dailyLife.questions': corrected.questions });
const updated = { modules: { ...modules, readingModule1: { dailyLife: corrected } } };
assert(verifyPatch(updated, changes));
assert.throws(() => assertUnchanged(first, updated));
assertUnchanged(second, updated);
console.log('Audit transaction checks passed for Exam, Coach and Mock sets.');
