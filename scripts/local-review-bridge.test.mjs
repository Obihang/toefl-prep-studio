import { test } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { createBridge } from './local-review-bridge.mjs';
test('restrict local routes, forward only review data and expose model identity', async (t) => {
  const calls = [];
  const server = createBridge(async (url, init) => {
    calls.push({ url, ...init });
    if (calls.length === 3) throw new DOMException('Timeout', 'TimeoutError');
    if (calls.length === 4) throw new Error('Unavailable');
    return new Response('{}', { headers: { 'X-Routed-Via': 'test/example' } });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  function send(path, method = 'GET', origin = 'https://toefl-prep-git-dev-obi24.vercel.app') {
    return new Promise((resolve, reject) => {
      const req = request(
        {
          hostname: '127.0.0.1',
          port: server.address().port,
          method,
          path,
          headers: {
            host: '127.0.0.1:3011',
            origin,
            authorization: 'Bearer mock',
            cookie: 'ignore',
            'content-type': 'application/json',
          },
        },
        (res) => {
          res.resume();
          resolve(res);
        },
      );
      req.on('error', reject);
      req.end(method === 'POST' ? '{}' : undefined);
    });
  }
  assert.equal((await send('/v1/models', 'GET', 'https://example.org')).statusCode, 403);
  assert.equal((await send('/admin')).statusCode, 403);
  assert.equal((await send('/v1/chat/completions', 'OPTIONS')).statusCode, 204);
  assert.equal((await send('/v1/models', 'POST')).statusCode, 405);
  assert.equal(calls.length, 0);
  assert.equal((await send('/v1/models')).statusCode, 200);
  const res = await send('/v1/chat/completions', 'POST');
  assert.equal((await send('/v1/chat/completions', 'POST')).statusCode, 504);
  assert.equal((await send('/v1/chat/completions', 'POST')).statusCode, 502);
  assert.equal(res.headers['x-routed-via'], 'test/example');
  assert.equal(calls[1].url, 'http://127.0.0.1:3001/v1/chat/completions');
  assert.equal(calls[1].headers.cookie, undefined);
  assert.equal(calls[1].headers.authorization, 'Bearer mock');
  assert.equal(calls[1].redirect, 'error');
  assert.equal(calls[1].body.toString(), '{}');
});
