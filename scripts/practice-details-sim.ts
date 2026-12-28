import assert from 'node:assert/strict';
import { CURATED_MOCK_EXAM_SETS } from '../src/utils/mockExamSetsBank';
import { readFileSync } from 'node:fs';
import { normalizeBuildSentenceItem } from '../src/utils/taskNormalizer';
import { sameMaterial, preferFreshMaterial } from '../src/utils/sameMaterial';
import { dailyProgress } from '../src/utils/dailyProgress';
import { interviewPrompt } from '../src/utils/interviewPrompt';

const bank = readFileSync(new URL('../src/utils/mockExamSetsBank.ts', import.meta.url), 'utf8');
const targets = [...bank.matchAll(/targetSentence: .(.+).,/g)];
assert.equal(targets.length, CURATED_MOCK_EXAM_SETS.length * 3);
for (const [,targetSentence] of targets) {
  const row = normalizeBuildSentenceItem({targetSentence}, 0);
  const tiles = [...row.words];
  for (const chunk of row.targetChunks) {
    assert.ok(tiles.includes(chunk));
    tiles.splice(tiles.indexOf(chunk),1);
  }
  assert.equal([row.framePrefix,...row.targetChunks,row.frameSuffix].join(' ').replace(/\s+([.?!])/g,'$1').trim(),row.targetSentence);
}
const reading = { title: 'The History of Linear Perspective' };
const talk = { title: 'Linear Perspective in Painting' };
const other = { title: 'Language Acquisition' };
assert.ok(sameMaterial(reading,talk));
assert.deepEqual(preferFreshMaterial([talk,other],'listening-academic-talk',[{section:'Reading',taskTitle:reading.title}]),[other]);
const details = [{elapsedMs:100,items:[{response:'yes'}]}];
assert.deepEqual(dailyProgress('all',[],[{date:new Date().toISOString(),details} as any],[]).mockScores[0].details, details);
assert.match(interviewPrompt({question:'Which do you prefer?'},1),/preferences/);
console.log('Passed',targets.length,'mock sentence puzzles, topic rotation, export and interview checks.');
