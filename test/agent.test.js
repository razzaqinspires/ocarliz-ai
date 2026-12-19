import test from 'node:test';
import assert from 'node:assert/strict';
import { OcarLizAgent } from '../src/core/agent.js';

test('uses supplied bot context rather than duplicating persisted server history', async () => {
  const calls = [];
  const memory = {
    async get() { return [{ role: 'user', content: 'old persisted turn' }]; },
    async append(userId, message) { calls.push({ userId, ...message }); }
  };
  const providerManager = {
    async generate(messages) {
      assert.deepEqual(messages, [
        { role: 'system', content: 'System context' },
        { role: 'user', content: 'recent user turn' },
        { role: 'assistant', content: 'recent answer' },
        { role: 'user', content: 'new question' }
      ]);
      return { answer: 'new answer', provider: 'ollama-primary' };
    }
  };
  const agent = new OcarLizAgent({ providerManager, memory, maxContext: 16 });
  const result = await agent.respond({
    userId: 'user-1',
    message: 'new question',
    systemPrompt: 'System context',
    history: [
      { role: 'user', content: 'recent user turn' },
      { role: 'assistant', content: 'recent answer' }
    ]
  });

  assert.equal(result.answer, 'new answer');
  assert.equal(result.provider, 'ollama-primary');
  assert.equal(calls.length, 2);
  assert.deepEqual(calls.map(row => row.role), ['user', 'assistant']);
});

test('rejects missing user identity and empty messages', async () => {
  const agent = new OcarLizAgent({
    providerManager: { async generate() { throw new Error('should_not_run'); } },
    memory: { async get() { return []; }, async append() {} }
  });
  await assert.rejects(agent.respond({ userId: '', message: 'hello' }), /user_id_required/);
  await assert.rejects(agent.respond({ userId: 'user-1', message: ' ' }), /message_required/);
});
