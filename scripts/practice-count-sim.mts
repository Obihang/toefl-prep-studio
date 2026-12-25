import assert from 'node:assert/strict';
import {isQuestionCompleted, getCompletedQuestionIds, markQuestionCompleted} from '../src/utils/scoreTracker';

const store = new Map<string, string>();
Object.assign(globalThis, {
  window: new EventTarget(),
  localStorage: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
  },
});

const title = 'University Interview Simulation';
const bank = [{id: 'original', title}];
const practiced = () => {
  const completed = new Set(getCompletedQuestionIds());
  return bank.filter(q => isQuestionCompleted(q, completed)).length;
};
markQuestionCompleted(bank[0]);
assert.equal(practiced(), 1);
for (let i = 1; i <= 5; i++) {
  bank.push({id: 'seed-' + i, title});
  assert.equal(practiced(), 1);
}
markQuestionCompleted(bank[2]);
markQuestionCompleted(bank[2]);
assert.equal(practiced(), 2);
assert.ok(isQuestionCompleted({title}));
assert.ok(!isQuestionCompleted({data: {questionDocId: 'fresh', title}}));
assert.ok(isQuestionCompleted({content: {questionDocId: 'seed-2', title}}));
console.log('Practice count stable across five same-title seeds and duplicate submissions.');
