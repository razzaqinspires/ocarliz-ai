import { OllamaProvider } from './ollama-provider.js';

export class ProviderManager {
  constructor({ providers, logger = console }) { this.providers = providers; this.logger = logger; this.healthCache = new Map(); }
  async generate(messages) {
    const failures = [];
    for (const provider of this.providers) {
      try {
        const answer = await provider.generate(messages);
        if (answer?.trim()) return { answer: answer.trim(), provider: provider.name };
        throw new Error('empty_response');
      } catch (error) {
        failures.push({ provider: provider.name, message: error.message });
        this.logger.warn?.({ provider: provider.name, error: error.message }, 'AI provider failed; trying fallback');
      }
    }
    const error = new Error('all_ai_providers_unavailable'); error.failures = failures; throw error;
  }
  async health() {
    return Promise.all(this.providers.map(async p => {
      try { const result = await p.health(); return { name: p.name, ...result }; }
      catch (e) { return { name: p.name, available: false, error: e.message }; }
    }));
  }
}

export class OllamaProviderAdapter extends OllamaProvider {
  constructor(options) { super(options); this.name = options.name || 'ollama'; }
  async health() {
    const r = await fetch(`${this.baseUrl}/api/tags`, { signal: AbortSignal.timeout(2500) });
    if (!r.ok) return { available: false, status: r.status };
    const data = await r.json();
    const models = (data.models || []).map(x => x.name);
    return { available: models.some(x => x === this.model || x.startsWith(this.model + ':')), model: this.model, models: models.slice(0, 10) };
  }
}
