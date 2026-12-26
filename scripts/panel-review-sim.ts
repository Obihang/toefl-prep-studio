import assert from 'node:assert/strict';
import { makePanelReview } from '../src/utils/panelReview';
import { ReviewUnavailable } from '../src/utils/aiQuestionReview';
import { listLocalModels, askLocal } from '../src/utils/localReview';
async function run() {
  const c = { key: 'fake-test-value', models: ['a', 'b', 'c'] as [string, string, string] };
  const task = { script: 'Where is the exit?', options: ['Red', 'Left', 'Down'], answer: 0 };
  const check = async (choices: number[], models = c.models, multi = true) => {
    const visited: number[] = [];
    const review = makePanelReview(
      async (_, i, input) => {
        visited.push(i);
        assert(!('answer' in input.questions[0]));
        if (choices[i] === -2) throw Error('SECRET');
        return {
          model: models[i],
          data:
            choices[i] === -1
              ? { issue: 'unclear' }
              : {
                  answers: [
                    { index: 0, choice: choices[i], quote: task.script, reason: 'Justification ' + i },
                  ],
                },
        };
      },
    );
    const result = await review('listening-choose-response', task, c, multi);
    return [result.status, visited.length];
  };
  assert.deepEqual(await check([1, 1]), ['repair', 2]);
  assert.deepEqual(await check([1, 2, 1]), ['repair', 3]);
  assert.deepEqual(await check([1, 2, 0]), ['review', 3]);
  assert.deepEqual(await check([1, 1, 1], ['foo/a', 'a:free', 'a']), ['review', 3]);
  assert.deepEqual(await check([-1, 0, 0]), ['pass', 3]);
  await assert.rejects(check([-2]), ReviewUnavailable);
  await assert.rejects(makePanelReview(async () => { throw Error(); })('listening-choose-response', task, null, false), /Connect FreeLLMAPI/);
  assert.deepEqual(await check([1], c.models, false), ['repair', 1]);
  await assert.rejects(
    check([1, -2, -2]),
    (e) => e instanceof ReviewUnavailable && !e.message.includes('SECRET'),
  );
  assert.deepEqual(await check([1, 1, 1], ['cache', 'idempotency', 'a']), ['review', 3]);
  globalThis.fetch = async () => Response.json({
    data: [
      { id: 'auto' }, { id: 'fusion' }, { id: 'auto:fast' }, { id: 'claude-alias' },
      { id: 'limited', execution_status: 'exhausted' },
      { id: 'missing', execution_status: 'needsKey' },
      { id: 'off', execution_status: 'ready', available: false },
      { id: 'one', execution_status: 'ready' },
      { id: 'two', execution_status: 'ready' },
    ].map(row => ({ ...row, owned_by: 'freellmapi' })),
  });
  const availableModels = await listLocalModels(c.key);
  assert.deepEqual(availableModels, ['auto', 'one', 'two']);
  const requested: string[] = [];
  const autoReview = makePanelReview(async (config, slot) => {
    requested.push(config.models[slot]);
    return {
      model: slot === 0 ? 'provider/one:free' : config.models[slot],
      data: { answers: [{ index: 0, choice: 0, quote: task.script, reason: 'Justification' }] },
    };
  });
  const result = await autoReview('listening-choose-response', task, {
    key: c.key, models: ['auto', 'auto', 'auto'], availableModels,
  }, true, true);
  assert.equal(result.status, 'pass');
  assert.deepEqual(requested, ['auto', 'two']);
  globalThis.fetch = async (url, init) => {
    assert.equal(init?.redirect, 'error');
    assert.equal(init?.credentials, 'omit');
    assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer ' + c.key);
    if (url === 'http://127.0.0.1:3011/v1/models') return Response.json({ data: [{ id: 'a' }, { id: 'a' }] });
    assert.equal(url, 'http://127.0.0.1:3011/v1/chat/completions');
    assert(!String(init?.body).includes(c.key));
    assert.equal(JSON.parse(String(init?.body)).model, 'c');
    return Response.json(
      { choices: [{ message: { content: '{"ok":true}' } }] },
      { headers: { 'X-Routed-Via': 'actual/model' } },
    );
  };
  assert.deepEqual(await listLocalModels(c.key), ['a']);
  assert.deepEqual(await askLocal(c, 2, { mode: 'prompt' }), { data: { ok: true }, model: 'actual/model' });
  globalThis.fetch = async () => new Response(c.key, { status: 429 });
  await assert.rejects(
    listLocalModels(c.key),
    (e) => e instanceof Error && !e.message.includes(c.key) && e.message.includes('429'),
  );
  console.log('Panel review simulation passed');
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
