import assert from 'node:assert/strict';
import { advance, drills, missedParts, readAttempts, targetFor, upcoming } from '../src/utils/memoryTrainer';
import { localDay } from '../src/utils/dailyProgress';

assert.equal(new Set(drills.map(d => d.text)).size, 65);
for (let n = 6; n <= 18; n++) {
  const group = drills.filter(d => d.length === n);
  assert.equal(group.length, 5);
  for (const d of group) {
    assert.equal(d.steps.at(-1), d.text);
    assert.ok(d.steps.every(step => d.text.endsWith(step)));
  }
  const rows = group.map(({ text, length }, i) => ({
    text, length, response: '', at: new Date(2026, 11, 25, 12).toISOString(),
    percentage: i ? 100 : 0, first: true, target: targetFor(n), missed: {}, extras: []
  }));
  assert.equal(advance(rows, n), Math.min(n + 1, 18));
  assert.equal(advance([...rows.slice(0,4), {...rows[4], first:false}], n), n);
  assert.equal(upcoming(rows, n, true, '2026-12-25').due, false);
  assert.equal(upcoming(rows, n, true, '2026-12-26').drill.text, rows[0].text);
  assert.equal(upcoming(rows, n, false).due, false);
  assert.equal(upcoming(rows.slice(0,4), n, false).drill.text, rows[4].text);
  Object.assign(globalThis, { localStorage: { getItem: () => JSON.stringify(rows) } });
  assert.deepEqual(readAttempts('test').filter(r => localDay(r.at) === '2026-12-25'), rows);
}
assert.deepEqual(missedParts(['a','x','b','c'].map(word => ({word,status:word === 'x' ? 'extra':'missed'}))),
  {Beginning:['a'], Middle:['b'], End:['c']});
console.log('Memory Trainer checks passed');
