import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  normalizeCompleteWordsTask,
  validateNormalizedTask,
  normalizeBuildSentenceItem,
} from '../src/utils/taskNormalizer';
import { repairPassage } from '../src/utils/questionRepairs';
import { repairSaved, sameRepairValue } from '../src/utils/planRepair';

const items = [{ answer: 'a', words: ['a', 'b'] }];
const reordered = [{ words: ['a', 'b'], answer: 'a' }];
const plan = { path: 'mock_exam_sets/test', fields: { 'writing.items': items }, changes: [] };
assert(sameRepairValue(items, reordered));
assert(repairSaved(plan, { writing: { items: reordered }, other: 1 }));
assert(!repairSaved(plan, { writing: { items: [{ ...items[0], answer: 'b' }] } }));
assert(!repairSaved(plan, undefined));
assert(!sameRepairValue(items, [{ ...items[0], words: ['b', 'a'] }]));
assert(!sameRepairValue(items, [{ ...items[0], extra: true }]));

const damaged =
  'Many organisms produce light thrgh chical reactns invlving specl protns. This stnge phenomenon';
const corrected =
  'Many organisms produce light through chemical reactions involving special proteins. This strange phenomenon';
assert.equal(repairPassage(damaged), corrected);
const source =
  'The red web retained ash at 31.1 degrees and 73.8 atmospheres. ' +
  damaged +
  ' helps animals attract mates or confuse hungry predators. Scientists continue studying these ocean depths. More work is needed.';
const prepared = normalizeCompleteWordsTask({ text: source });
assert.equal(prepared.text.replace(/[\[\]]/g, ''), source.replace(damaged, corrected));
assert.equal(prepared.blanks.length, 10);
assert.equal(normalizeCompleteWordsTask(prepared).text, prepared.text);
assert(validateNormalizedTask('complete-words', prepared));
const badKey = structuredClone(prepared);
badKey.blanks[1].answer = 'wrong';
assert(!validateNormalizedTask('complete-words', badKey));
assert(
  !validateNormalizedTask('complete-words', { ...prepared, text: prepared.text.replace('ash', 'thrgh') }),
);

if (process.argv[2]) {
  const db = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const tasks = db.examBank['complete-words'].map((r: any) => r.content ?? r);
  for (const set of db.mockExamSets) {
    for (const stage of Object.values<any>(set.modules)) {
      if (stage.completeWords) tasks.push(stage.completeWords);
      if (stage.buildSentence) {
        for (const [i, item] of stage.buildSentence.items.entries()) {
          const result = normalizeBuildSentenceItem(item, i);
          const full = [result.framePrefix, ...result.targetChunks, result.frameSuffix].join(' ');
          const clean = (s: string) =>
            s
              .replace(/^speaker [ab]:/i, '')
              .replace(/[^a-z0-9]+/gi, ' ')
              .trim()
              .toLowerCase();
          assert.equal(clean(full), clean(result.targetSentence), set.id + ' sentence ' + (i + 1));
        }
      }
    }
  }
  for (const task of tasks) {
    const n = normalizeCompleteWordsTask(task);
    assert.equal(n.blanks.length, 10, task.title);
    assert.equal(normalizeCompleteWordsTask(n).text, n.text, task.title);
    assert(validateNormalizedTask('complete-words', n), task.title);
  }
  console.log('Checked ' + tasks.length + ' passages and all mock sentence frames');
}
console.log('Question repair tests passed');
