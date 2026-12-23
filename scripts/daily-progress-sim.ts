import assert from 'node:assert/strict';
import { dailyProgress, choiceDetail, localDay } from '../src/utils/dailyProgress';
import type { PracticeRecord } from '../src/utils/scoreTracker';

process.env.TZ = 'Asia/Kathmandu';
const date = '2026-12-22T18:15:00Z';
const yesterday = '2026-12-22T18:14:59Z';
const day = '2026-12-23';
assert.equal(localDay(date), day);
const question = { q:'Which city?', options:['Rome','Paris'], answer:0, why:'The passage mentions Rome.' };
const record: PracticeRecord = {
  id:'private-id', date, taskTitle:'Travel', taskType:'reading-passage', section:'Reading',
  score:1, maxScore:3, scaledScore30:10, timeSpentSeconds:40,
  answers:[choiceDetail(question,0),choiceDetail(question,1),choiceDetail(question)]
};
const result = dailyProgress(day,[record,{...record, date:yesterday},
  {...record,section:'Writing',answers:undefined,studentResponse:'My essay'}],[],[]);
assert.equal(result.attempts.length,2);
assert.equal(result.attempts[0].answers,null);
assert.equal(result.attempts[0].response,'My essay');
assert.equal(result.attempts[1].answers?.[1].expected,'Rome');
assert.equal(result.attempts[1].answers?.[1].response,'Paris');
assert.equal(JSON.stringify(result).includes('private-id'),false);
assert.deepEqual(result.sections.find(s => s.section === 'Reading'),{section:'Reading',attempts:1,estimatedSeconds:40,
  meanPracticeBand:null,recordedItems:3,correct:1,incorrect:1,unanswered:1});
assert.equal(dailyProgress('2026-12-24',[record],[],[]).attempts.length,0);
console.log('Daily progress checks passed');
