import assert from 'node:assert/strict';
import fs from 'node:fs';
import { reviewTask } from '../src/utils/aiQuestionReview';
import { reviewEndpoint } from '../src/server/questionReview';
import { enumerateTargets } from '../src/utils/auditTargets';
async function test() {
  const type = 'listening-choose-response';
  const q = {
    script: 'Where is the exit?',
    options: ['Red', 'Left'],
    answer: 0,
    correctAnswer: 0,
    why: 'old',
    createdBy: 'private',
  };
  const answers = [{ index: 0, choice: 1, quote: 'Where is the exit?', reason: 'Direction' }];
  const check = async (input: any) => {
    assert.deepEqual(Object.keys(input.questions[0]), ['index', 'prompt', 'excerpt', 'options']);
    assert(!JSON.stringify(input).includes('private'));
    return { answers };
  };
  const result = await reviewTask(type, q, check);
  assert.equal(result.status, 'repair');
  assert.equal(result.corrected.correctAnswer, 1);
  assert.equal(result.corrected.answer, 1);
  assert.equal(q.answer, 0);
  assert.equal((await reviewTask(type, result.corrected, check)).status, 'pass');
  assert.equal(
    (await reviewTask(type, q, async () => ({ answers: [{ ...answers[0], quote: 'fabrication' }] }))).status,
    'review',
  );
  assert.equal((await reviewTask(type, q, async () => ({ issue: 'ambiguous' }))).status, 'review');
  await assert.rejects(reviewTask(type, q, async () => ({ answers: [] })));
  const res: any = {
    status(code: number) {
      this.code = code;
      return this;
    },
    json(data: any) {
      this.data = data;
    },
  };
  const original = global.fetch;
  try {
    global.fetch = async (url, init) => {
      assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
      assert(JSON.parse(String(init?.body)).messages[0].content.includes('independently'));
      return Response.json({ choices: [{ message: { content: JSON.stringify({ answers }) } }] });
    };
    const body = { provider: 'groq', promptData: { mode: 'choices', questions: [] } };
    await reviewEndpoint(body, {}, res);
    assert.equal(res.code, 400);
    await reviewEndpoint(body, { 'x-api-key': 'fixture' }, res);
    assert.equal(res.code, 200);
    assert.deepEqual(res.data.data.answers, answers);
    global.fetch = async () => Response.json({ choices: [{ message: { content: 'not JSON' } }] });
    await reviewEndpoint(body, { 'x-api-key': 'fixture' }, res);
    assert.equal(res.data.code, 'invalid_output');

    const headers = { 'x-api-key': 'fixture' };
    const tried: string[] = [];
    global.fetch = async (_, init) => {
      tried.push(JSON.parse(String(init?.body)).model);
      if (tried.length === 1) return Response.json({ error: { message: 'model retired' } }, { status: 404 });
      return Response.json({ choices: [{ message: { content: JSON.stringify({ answers }) } }] });
    };
    await reviewEndpoint(body, headers, res);
    assert.equal(res.code, 200);
    assert.equal(new Set(tried).size, 2);
    for (const [error, code, http] of [
      [new TypeError('fetch failed'), 'connection_failed', 502],
      [new DOMException('aborted', 'AbortError'), 'provider_error', 504],
      [Object.assign(Error('private detail'), { statusCode: 429 }), 'provider_error', 429],
      [Error('Empty response received from fixture'), 'empty_output', 502],
    ] as const) {
      let attempts = 0;
      global.fetch = async () => {
        attempts++;
        throw error;
      };
      await reviewEndpoint(body, headers, res);
      assert.equal(attempts, 1);
      assert.equal(res.code, http);
      assert.equal(res.data.code, code);
      assert(!JSON.stringify(res.data).includes('private detail'));
    }

    const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    try {
      const keys = new Map([
        ['toefl_key_groq', 'fixture'],
        ['toefl_key_gemini', 'fixture'],
      ]);
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: { getItem: (key: string) => keys.get(key) ?? null },
      });
      let calls = 0;
      global.fetch = async () =>
        Response.json({ success: true, data: { answers: ++calls === 1 ? [] : answers } });
      assert.equal((await reviewTask(type, q)).status, 'repair');
      assert.equal(calls, 2);
      global.fetch = async () => Response.json({ error: 'private detail' }, { status: 429 });
      await assert.rejects(
        reviewTask(type, q),
        (e: Error) =>
          ['gemini', 'groq', '429'].every((s) => e.message.includes(s)) &&
          !e.message.includes('private detail'),
      );
      const pool = await import('../src/services/geminiService');
      let retries = 0;
      await assert.rejects(pool.executeWithFallback(async () => ++retries), /cooling down/);
      assert.equal(retries, 0);
      pool.resetAllProviderCooldowns();
      calls = 0;
      global.fetch = async () => {
        calls++;
        return Response.json({ requestId: 'fixture' }, { status: 429 });
      };
      await assert.rejects(reviewTask(type, q), /Studio request limit/);
      assert.equal(calls, 1);
      assert.equal(pool.getCooldownUntil('groq'), 0);
      assert.equal(pool.getCooldownUntil('gemini'), 0);
      keys.clear();
      await assert.rejects(reviewTask(type, q), /Add a provider key/);
    } finally {
      if (storage) Object.defineProperty(globalThis, 'localStorage', storage);
      else Reflect.deleteProperty(globalThis, 'localStorage');
    }
  } finally {
    global.fetch = original;
  }
  if (process.argv[2]) {
    const db = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
    const tasks = [
      ...Object.entries<any[]>(db.examBank).flatMap(([type, items]) =>
        items.map((item) => ({ type, content: item.content ?? item })),
      ),
      ...db.mockExamSets.flatMap((m: any) => enumerateTargets('mock_exam_sets', m.id, m)),
    ];
    const counts: Record<string, number> = {};
    for (const { type, content } of tasks) {
      const r = await reviewTask(type, content, async (input) => {
        counts[input.mode] = (counts[input.mode] || 0) + 1;
        if (input.mode === 'choices')
          return {
            answers: input.questions.map((q: any) => ({
              index: q.index,
              choice: 0,
              quote: (input.source || q.prompt).slice(0, 40),
              reason: 'simulation',
            })),
          };
        if (input.mode === 'sentences')
          return { solutions: content.items.map((i: any) => i.targetSentence || i.answer) };
        return { ok: true };
      });
      assert(['repair', 'pass', 'review'].includes(r.status));
    }
    console.log('Offline review coverage', tasks.length, counts);
  }
  console.log('Review checks passed');
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
