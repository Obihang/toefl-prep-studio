import assert from 'node:assert/strict';
import { checkGeneratedTask } from '../src/utils/generationReview';

async function run() {
  const type = 'listening-choose-response';
  const original = {
    script: 'Where is the exit?',
    options: ['Red.', 'On your left.', 'Perhaps.', 'At noon.'],
    answer: 0,
  };
  const corrected = { ...original, answer: 1 };
  const pass = { status: 'pass', reason: 'Supported' } as const;
  const repair = { status: 'repair', reason: 'Location', corrected } as const;
  const flagged = { status: 'review', reason: 'Ambiguous' } as const;
  let calls = 0;
  const result = await checkGeneratedTask(type, original, async (_, task) => {
    calls++;
    return task === original ? repair : pass;
  });
  assert.equal(result, corrected);
  assert.equal(calls, 2);
  assert.equal(await checkGeneratedTask(type, corrected, async () => pass), corrected);
  await assert.rejects(checkGeneratedTask(type, original, async () => repair), /could not confirm/);
  await assert.rejects(checkGeneratedTask(type, original, async () => flagged), /Ambiguous/);
  await assert.rejects(checkGeneratedTask(type, {}, async () => pass), /invalid/);
  await assert.rejects(checkGeneratedTask(type, original, async () => ({ ...repair, corrected: {} })), /invalid/);
  await assert.rejects(checkGeneratedTask(type, original, async () => { throw Error('offline'); }), /offline/);
  console.log('Automatic generation review tests passed');
}

run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
