import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURATED_MOCK_EXAM_SETS as mocks } from '../src/utils/mockExamSetsBank';
import { CURATED_LISTEN_REPEAT, CURATED_SPEAKING_INTERVIEWS } from '../src/data/curatedQuestions';
import { normalizeTaskData } from '../src/utils/taskNormalizer';

const bank = (type: string) => JSON.parse(readFileSync('public/question-bank/' + type + '.json', 'utf8'));
const interviews = [...bank('speaking-interview'), ...CURATED_SPEAKING_INTERVIEWS,
  ...mocks.map(m => m.modules.speaking.speakingInterview)];
const repeats = [...bank('speaking-listen-repeat'), ...CURATED_LISTEN_REPEAT,
  ...mocks.map(m => m.modules.speaking.listenRepeat)];
for (const raw of interviews) {
  const task = normalizeTaskData(raw, 'speaking-interview');
  assert.equal(task.questions.length, 4);
  for (const [i, q] of task.questions.entries()) {
    assert.ok(i ? q.transitionCue : q.spokenIntro, task.title + ' ' + i);
    assert.equal(q.prepTimeSeconds, 0);
    assert.equal(q.responseTimeSeconds, 45);
  }
}
for (const raw of repeats) {
  const task = normalizeTaskData(raw, 'listen-repeat');
  assert.equal(task.sentences.length, 7);
  assert.equal(new Set(task.sentences).size, 7);
}
const lab = mocks[1].modules.speaking.listenRepeat;
assert.equal(normalizeTaskData(lab, 'listen-repeat').speakerName, 'Lab Instructor');
assert.equal(normalizeTaskData({...lab, isManualDevEdit: true}, 'listen-repeat').title, lab.title);
console.log('Speaking checks passed', interviews.length, repeats.length);
