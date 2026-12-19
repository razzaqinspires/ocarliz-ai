import test from 'node:test';
import assert from 'node:assert/strict';
import { OcarLizAgent } from '../src/core/agent.js';

test('history supplied by the bot is used as the request context', async () => {
  let generated;
  const agent = new OcarLizAgent({
    providerManager: {
      async generate(messages) {
        generated = messages;
        return { answer: 'OK', provider: 'ollama-primary' };
      }
    },
    memory: {
      async get() { throw new Error('persisted history should not be loaded when client context is supplied'); },
      async append() {}
    }
  });
  await agent.respond({
    userId: 'jid:123',
    message: 'current message',
    systemPrompt: 'OCARLIZ system prompt',
    history: [{ role: 'user', content: 'previous message' }]
  });
  assert.deepEqual(generated, [
    { role: 'system', content: 'OCARLIZ system prompt' },
    { role: 'user', content: 'previous message' },
    { role: 'user', content: 'current message' }
  ]);
});
