// Run against the private Dec 23 mock audit export. No network or database writes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planRepair, repairSaved, repairPaths } from '../src/utils/planRepair';
import { validateNormalizedTask } from '../src/utils/taskNormalizer';

async function run() {
  const { findings } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  assert.equal(findings.length, 30);
  const rows = new Map<string, any>();
  for (const { path, prefix, content } of findings) {
    const [, stage, key] = prefix.split('.');
    if (!rows.has(path)) rows.set(path, { modules: {} });
    (rows.get(path).modules[stage] ??= {})[key] = content;
  }
  let changes = 0, blanks = 0;
  for (const [path, row] of rows) {
    assert(repairPaths.includes(path));
    const plan = await planRepair(path, row);
    changes += plan.changes.length;
    assert(!repairSaved(plan, row));
    const stale = structuredClone(row);
    for (const module of Object.values<any>(stale.modules))
      for (const task of Object.values<any>(module)) task.title += ' edited';
    assert.deepEqual((await planRepair(path, stale)).fields, {});
    for (const [field, value] of Object.entries(plan.fields)) {
      const [, stage, key, name] = field.split('.');
      const task = row.modules[stage][key];
      task[name] = value;
      if (name === 'text') {
        assert.equal(task.text.split('[').length - 1, 10);
        assert(validateNormalizedTask('complete-words', task), task.title);
        blanks++;
      }
      if (name === 'questions' && stage === 'readingModule2Hard') {
        assert.equal(task.questions[3].answer, 3);
        assert.equal(task.questions[3].correctAnswer, 3);
      }
      if (key === 'buildSentence') {
        const item = task.items[0];
        assert.deepEqual([...item.words].sort(), [...item.targetChunks].sort());
        assert.equal(item.framePrefix + ' ' + item.targetChunks.join(' ') + item.frameSuffix, item.answer);
      }
    }
    assert(repairSaved(plan, row));
    assert.deepEqual((await planRepair(path, row)).fields, {});
  }
  assert.equal(blanks, 5);
  assert.equal(changes, 12);
  console.log('12 repairs across 5 sets verified, stale and repeat previews skipped.');
}
run();
