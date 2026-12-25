// Only the dev dashboard can use this loopback relay. Never log headers or request bodies.
import { createServer } from 'node:http';
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const origin = 'https://toefl-prep-git-dev-obi24.vercel.app';
export function createBridge(request = fetch) {
  return createServer(async (req, res) => {
    const method = req.url === '/v1/models' ? 'GET' : req.url === '/v1/chat/completions' ? 'POST' : null;
    if (!method || req.headers.origin !== origin || req.headers.host !== '127.0.0.1:3011') {
      return res.writeHead(403).end();
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'OPTIONS') {
      return res
        .writeHead(204, {
          'Access-Control-Allow-Methods': method,
          'Access-Control-Allow-Headers': 'authorization,content-type',
          'Access-Control-Allow-Private-Network': 'true',
        })
        .end();
    }
    if (req.method !== method) return res.writeHead(405).end();
    const headers = {};
    if (req.headers.authorization) headers.authorization = req.headers.authorization;
    try {
      let body;
      if (method === 'POST') {
        if (!req.headers['content-type']?.startsWith('application/json')) return res.writeHead(415).end();
        headers['content-type'] = 'application/json';
        const chunks = [];
        let length = 0;
        for await (const chunk of req) {
          if ((length += chunk.length) > 512 * 1024) return res.writeHead(413).end();
          chunks.push(chunk);
        }
        body = Buffer.concat(chunks);
      }
      const cancel = new AbortController();
      res.on('close', () => cancel.abort());
      const path = method === 'GET' ? '/v1/models?available=true&execution_status=ready' : req.url;
      const reply = await request('http://127.0.0.1:3001' + path, {
        method,
        headers,
        body,
        redirect: 'error',
        signal: AbortSignal.any([cancel.signal, AbortSignal.timeout(60000)]),
      });
      res.setHeader('Access-Control-Expose-Headers', 'X-Routed-Via, Retry-After');
      for (const name of ['x-routed-via', 'retry-after']) {
        if (reply.headers.has(name)) res.setHeader(name, reply.headers.get(name));
      }
      const data = reply.ok ? await reply.text() : '{}';
      res.writeHead(reply.status, { 'content-type': 'application/json' }).end(data);
    } catch (error) {
      res.writeHead(error?.name === 'TimeoutError' ? 504 : 502).end('{}');
    }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  createBridge().listen(3011, '127.0.0.1', () =>
    console.log('Local review bridge ready for ' + origin + ' (Ctrl+C stops it).'),
  );
}
