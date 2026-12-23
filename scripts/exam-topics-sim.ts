import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACADEMIC_TOPICS } from '../src/constants/filters';
import { createTopicRotation, pickPracticeItem } from '../src/utils/examTopics';
import { normalizeQuestionBankItem, validateNormalizedTask } from '../src/utils/taskNormalizer';
import { isHighQualityTask } from '../src/utils/questionValidator';

const next = createTopicRotation();
for (let i = 0; i < 20; i++) {
  const cycle = ACADEMIC_TOPICS.map(() => {
    next('speaking-interview', 'exam', 'all');
    assert.equal(next('complete-words', 'exam', 'campus-life'), 'campus-life');
    return next('complete-words', 'exam', 'all');
  });
  assert.deepEqual(new Set(cycle), new Set(ACADEMIC_TOPICS));
}
const science = {topic: 'science-tech'};
const arts = {topic: 'arts-humanities'};
assert.equal(pickPracticeItem([science, science, arts], 'exam', 'all', science.topic), arts);
assert.equal(pickPracticeItem([science], 'exam', 'all', science.topic), science);

const ids = new Set();
for (const shard of ['complete-words','listening-announcement','reading-academic','speaking-interview','writing-email']) {
  const rows = JSON.parse(readFileSync('public/question-bank/' + shard + '.json', 'utf8'));
  for (const row of rows.filter((r: any) => r.id.startsWith('mix-'))) {
    assert(!ids.has(row.id));
    ids.add(row.id);
    const {taskType, content} = normalizeQuestionBankItem(row, shard);
    assert(validateNormalizedTask(taskType, content), row.id);
    assert(isHighQualityTask(content, taskType), row.id);
    assert.equal(content.topic, row.topic);
    if (row.text) {
      assert.equal(content.totalBlanks, 10);
      assert.equal(content.text.replace(/[\[\]]/g,''), row.text.replace(/[\[\]]/g,''));
    }
    row.questions?.forEach((q: any, i: number) => {
      if (q.options) {
        const actual = content.questions.find((item: any) => item.q === q.q);
        assert.equal(actual.options[actual.answer], q.options[q.answer]);
      }
      else assert.equal(content.questions[i].question, q.question);
    });
  }
}
assert.equal(ids.size, 13);
console.log('Topic rotation, selection and 13 Exam tasks passed');
