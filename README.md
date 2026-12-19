# OCARLIZ AI

Independent AI inference service for the OCARLIZ ecosystem. The AI server owns model inference, provider selection/fallback, conversation memory, and the authenticated HTTP API. OCARLIZ BOT is a separate client.

## Architecture

- **OCARLIZ BOT** remains a separate WhatsApp application and client.
- **OCARLIZ AI** is a persistent Node.js API service.
- **Ollama** runs as a separate inference process/service and is reached through `OLLAMA_BASE_URL`.
- **Vercel** can host the HTTPS API gateway in this repository; it proxies authenticated requests to the persistent OCARLIZ AI runtime.
- The runtime keeps per-user conversation records in JSONL. Mount persistent storage at `/data` and set `MEMORY_DIR=/data` in production.

## Local run

Node.js 22+ and Ollama running locally:

```bash
npm install
cp .env.example .env
ollama pull qwen2.5:3b
ollama pull llama3.2:3b
npm start
```

Set a long random `OCARLIZ_API_TOKEN`. Keep the API private or behind HTTPS. The `/v1/chat` endpoint requires `Authorization: Bearer <token>`; `/health` exposes only provider health metadata.

## API contract

`POST /v1/chat`

```json
{
  "userId": "user-123",
  "message": "Hello",
  "systemPrompt": "You are OCARLIZ...",
  "history": [
    { "role": "user", "content": "Earlier question" },
    { "role": "assistant", "content": "Earlier answer" }
  ]
}
```

The optional compact `history` field lets the bot provide its current context without duplicating previously persisted context. If omitted, the AI service uses its own JSONL conversation history.

## Provider fallback order

1. Primary Ollama model.
2. Optional Ollama fallback model.
3. Optional llama.cpp OpenAI-compatible server.
4. Optional LM Studio OpenAI-compatible server.

A provider is included only when configured. The current inference foundation is an open-weight model hosted by us; it is not a model trained from scratch. Custom pretraining and fine-tuning are separate research pipelines.

## Deployment

### Persistent AI runtime

Run `npm start` on a persistent container/server. Configure:

- `HOST=0.0.0.0`
- `PORT` to the platform-provided port (or `8787`)
- `OCARLIZ_API_TOKEN` to the same secret configured at the gateway
- `OLLAMA_BASE_URL` to the private Ollama service URL
- `OLLAMA_MODEL=qwen2.5:3b`
- `OLLAMA_FALLBACK_MODEL=llama3.2:3b`
- `MEMORY_DIR=/data` with a persistent volume mounted at `/data`

Do not expose Ollama's unauthenticated port publicly. Keep it on the host's private service network.

### Vercel HTTPS gateway

This repository also contains Vercel Functions. Set these encrypted Production environment variables:

- `OCARLIZ_UPSTREAM_URL`: base URL of the persistent AI runtime, without a trailing slash.
- `OCARLIZ_API_TOKEN`: the shared bearer token used by the gateway and AI runtime.

The gateway exposes `GET /health` and authenticated `POST /v1/chat`. The Vercel function does not run Ollama and does not store conversation memory; it forwards requests to the persistent runtime.

### OCARLIZ BOT

Set these private environment variables on the bot host:

- `OCARLIZ_AI_URL=https://ocarliz-ai.vercel.app`
- `OCARLIZ_AI_TOKEN`: same bearer token as the gateway.

The bot tries the remote OCARLIZ AI API first, then retains its configured local provider fallback if the remote service cannot be reached.

## Security

Do not commit `.env`, `data/`, user memory, API tokens, or model files. Use HTTPS for external traffic. Keep the Ollama endpoint private and protect the public chat endpoint with a long random bearer token. Apply request limits and monitor inference latency and resource usage.
