import { randomUUID } from 'node:crypto';

function cleanHistory(value, limit) {
  if (!Array.isArray(value)) return null;
  return value
    .filter(item => ['user', 'assistant'].includes(item?.role) && typeof item.content === 'string')
    .slice(-limit)
    .map(item => ({ role: item.role, content: item.content.trim().slice(0, 3000) }))
    .filter(item => item.content);
}

export class OcarLizAgent {
  constructor({ providerManager, memory, maxContext = 16 }) {
    this.providerManager = providerManager;
    this.memory = memory;
    this.maxContext = maxContext;
  }

  async respond({ userId, message, systemPrompt, history }) {
    const text = String(message ?? '').trim();
    const id = String(userId ?? '').trim();
    if (!id) throw new Error('user_id_required');
    if (!text) throw new Error('message_required');
    if (text.length > 12000) throw new Error('message_too_large');

    // A trusted client may send its own compact context. Otherwise the AI
    // service uses its own persisted JSONL history.
    const suppliedHistory = cleanHistory(history, this.maxContext);
    const previous = suppliedHistory ?? await this.memory.get(id, this.maxContext);
    const messages = [
      { role: 'system', content: String(systemPrompt || 'You are OCARLIZ, a precise and helpful assistant. Respond in the user language.').slice(0, 10000) },
      ...previous,
      { role: 'user', content: text }
    ];
    const result = await this.providerManager.generate(messages);
    await this.memory.append(id, { role: 'user', content: text });
    await this.memory.append(id, { role: 'assistant', content: result.answer });
    return { requestId: randomUUID(), answer: result.answer, provider: result.provider };
  }
}
