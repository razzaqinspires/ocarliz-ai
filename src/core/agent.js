import { randomUUID } from 'node:crypto';

export class OcarLizAgent {
  constructor({ provider, memory, maxContext = 16 }) { this.provider = provider; this.memory = memory; this.maxContext = maxContext; }
  async respond({ userId, message, systemPrompt }) {
    const text = String(message ?? '').trim();
    if (!text) throw new Error('message_required');
    if (text.length > 12000) throw new Error('message_too_large');
    const history = await this.memory.get(userId, this.maxContext);
    const requestId = randomUUID();
    const messages = [{ role: 'system', content: systemPrompt || 'You are OCARLIZ, a helpful and precise conversational AI. Reply in the user language.' }, ...history, { role: 'user', content: text }];
    const answer = await this.provider.generate(messages);
    await this.memory.append(userId, { role: 'user', content: text });
    await this.memory.append(userId, { role: 'assistant', content: answer });
    return { requestId, answer, usage: { inputCharacters: text.length, outputCharacters: answer.length } };
  }
}
