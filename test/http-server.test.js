import test from 'node:test';
import assert from 'node:assert/strict';
import { createApiServer } from '../src/http/server.js';

async function withServer(run) {
  const server = createApiServer({
    agent: {
      async respond(input) {
        return { requestId: 'test-request', answer: `Echo: ${input.message}`, provider: 'test-provider' };
      }
    },
    providerManager: {
      async health() {
        return [{ name: 'ollama-primary', available: true, model: 'qwen2.5:0.5b' }];
      }
    },
    token: 'test-token-with-more-than-32-characters',
    host: '127.0.0.1',
    port: 0
  });
  await new Promise((resolve, reject) => {
    if (server.listening) return resolve();
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

test('health is reachable at local and Vercel root paths', async () => {
  await withServer(async base => {
    for (const path of ['/health', '/']) {
      const response = await fetch(base + path);
      assert.equal(response.status, 200);
      const body = await response.json();
      assert.equal(body.service, 'ocarliz-ai');
      assert.equal(body.providers[0].available, true);
    }
  });
});

test('chat is reachable at local and Vercel root paths with bearer auth', async () => {
  await withServer(async base => {
    for (const path of ['/v1/chat', '/']) {
      const response = await fetch(base + path, {
        method: 'POST',
        headers: {
          authorization: 'Bearer test-token-with-more-than-32-characters',
          'content-type': 'application/json'
        },
        body: JSON.stringify({ userId: 'test-user', message: 'ping' })
      });
      assert.equal(response.status, 200);
      const body = await response.json();
      assert.equal(body.answer, 'Echo: ping');
    }
  });
});

test('root chat route rejects missing bearer token', async () => {
  await withServer(async base => {
    const response = await fetch(base + '/', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ userId: 'test-user', message: 'ping' })
    });
    assert.equal(response.status, 401);
  });
});
