export class OllamaProvider {
  constructor({ baseUrl, model, timeoutMs = 90000 }) { this.baseUrl = baseUrl.replace(/\/$/, ''); this.model = model; this.timeoutMs = timeoutMs; }
  async generate(messages) {
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: this.model, messages, stream: false }), signal: controller.signal });
      if (!response.ok) throw new Error(`ollama_http_${response.status}`);
      const data = await response.json(); const answer = data?.message?.content?.trim();
      if (!answer) throw new Error('empty_model_response'); return answer;
    } finally { clearTimeout(timer); }
  }
}
