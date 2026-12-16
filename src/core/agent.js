import { randomUUID } from 'node:crypto';
export class OcarLizAgent {
  constructor({ providerManager, memory, maxContext = 16 }) { this.providerManager = providerManager; this.memory = memory; this.maxContext = maxContext; }
  async respond({ userId, message, systemPrompt }) {
    const text = String(message ?? '').trim();
    if (!text) throw new Error('message_required');
    if (text.length > 12000) throw new Error('message_too_large');
    const history = await this.memory.get(userId, this.maxContext);
    const messages = [{ role: 'system', content: systemPrompt || 'You are OCARLIZ, a precise and helpful assistant. Respond in the user language.' }, ...history, { role: 'user', content: text }];
    const result = await this.providerManager.generate(messages);
    await this.memory.append(userId, { role: 'user', content: text });
    await this.memory.append(userId, { role: 'assistant', content: result.answer });
    return { requestId: randomUUID(), answer: result.answer, provider: result.provider };
  }
}
