export class OpenAICompatibleProvider {
  constructor({ name, baseUrl, model, apiKey = '', timeoutMs = 90000 }) {
    this.name = name; this.baseUrl = baseUrl.replace(/\/$/, ''); this.model = model; this.apiKey = apiKey; this.timeoutMs = timeoutMs;
  }
  async generate(messages) {
    const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(this.apiKey ? { authorization: `Bearer ${this.apiKey}` } : {}) },
      body: JSON.stringify({ model: this.model, messages, temperature: 0.7, stream: false }),
      signal: AbortSignal.timeout(this.timeoutMs)
    });
    if (!response.ok) throw new Error(`${this.name}_http_${response.status}: ${(await response.text()).slice(0,180)}`);
    const data = await response.json();
    const answer = data.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim()) throw new Error(`${this.name}_empty_response`);
    return answer;
  }
  async health() {
    const r = await fetch(`${this.baseUrl}/models`, { headers: this.apiKey ? { authorization: `Bearer ${this.apiKey}` } : {}, signal: AbortSignal.timeout(3000) });
    return { available: r.ok, status: r.status, model: this.model };
  }
}
