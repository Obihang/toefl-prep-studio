import assert from 'node:assert/strict';
import { handleGenerateTask } from '../src/server/geminiHandler';
import { setStoredApiKey } from '../src/utils/apiKey';
import { callBackendGenerate, getProviderPoolStatus, resetAllProviderCooldowns } from '../src/services/geminiService';

const storage = new Map<string, string>();
Object.assign(globalThis, { localStorage: {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
} });

for (const provider of ['nvidia', 'openrouter'] as const) {
  storage.clear();
  setStoredApiKey((provider === 'nvidia' ? 'nvapi-' : 'sk-or-') + 'x'.repeat(40), provider);
  for (const [scenario, expected] of [
    [401, 'Access denied'], [402, 'Billing'], [429, 'Rate limit or quota'],
    [500, 'HTTP 500'], ['timeout', 'Timeout'], ['', 'Empty response'], ['{}', 'Invalid response'],
  ] as const) {
    resetAllProviderCooldowns();
    globalThis.fetch = async (url, init) => {
      if (url === '/api/generate-task') {
        const body = JSON.parse(String(init?.body));
        const data = await handleGenerateTask(body.taskType, body.level, body.topic, body.options);
        return Response.json({ success: true, data });
      }
      if (scenario === 'timeout') throw new DOMException('Aborted', 'AbortError');
      if (typeof scenario === 'number') return Response.json({error: {message: 'private'}}, {status: scenario});
      return Response.json({choices: [{message: {content: scenario}}]});
    };
    await callBackendGenerate('write-email');
    const row = getProviderPoolStatus().find(item => item.provider === provider);
    assert.equal(row?.lastFailure, expected);
  }
  console.log(provider, 'passed all seven generation failure scenarios');
}
