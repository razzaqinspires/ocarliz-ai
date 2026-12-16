import { OllamaProviderAdapter } from '../providers/provider-manager.js';
import { OpenAICompatibleProvider } from '../providers/openai-compatible-provider.js';

export function buildProviders(env = process.env) {
  const providers = [];
  const addOllama = (name, baseUrl, model) => { if (baseUrl && model) providers.push(new OllamaProviderAdapter({ name, baseUrl, model, timeoutMs: Number(env.AI_PROVIDER_TIMEOUT_MS || 90000) })); };
  addOllama('ollama-primary', env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434', env.OLLAMA_MODEL || 'qwen2.5:3b');
  if (env.OLLAMA_FALLBACK_MODEL) addOllama('ollama-fallback', env.OLLAMA_FALLBACK_URL || env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434', env.OLLAMA_FALLBACK_MODEL);
  if (env.LLAMA_CPP_URL) providers.push(new OpenAICompatibleProvider({ name: 'llama-cpp', baseUrl: env.LLAMA_CPP_URL, model: env.LLAMA_CPP_MODEL || 'local-model', timeoutMs: Number(env.AI_PROVIDER_TIMEOUT_MS || 90000) }));
  if (env.LM_STUDIO_URL) providers.push(new OpenAICompatibleProvider({ name: 'lm-studio', baseUrl: env.LM_STUDIO_URL, model: env.LM_STUDIO_MODEL || 'local-model', timeoutMs: Number(env.AI_PROVIDER_TIMEOUT_MS || 90000) }));
  return providers;
}
