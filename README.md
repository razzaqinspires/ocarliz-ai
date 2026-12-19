# OCARLIZ AI

Independent AI inference service for the OCARLIZ ecosystem. The AI server owns model inference, provider selection, conversation context, and the authenticated HTTP API. OCARLIZ BOT remains a separate WhatsApp client.

## Architecture

- **OCARLIZ BOT** is a separate WhatsApp application and API client.
- **OCARLIZ AI** is the independent HTTP API and model inference runtime.
- **Ollama** runs privately inside the OCARLIZ AI container on loopback. Its unauthenticated port is not exposed publicly.
- **Vercel Container Runtime** runs the Node.js API and Ollama CPU runtime in one container image.
- The public API is protected by an encrypted OCARLIZ_API_TOKEN environment variable.

## Local run

Node.js 22+ and Ollama running locally:

```bash
npm install
cp .env.example .env
ollama pull qwen2.5:3b
ollama pull llama3.2:3b
npm start
```

Set a long random OCARLIZ_API_TOKEN. Keep the API private or behind HTTPS. The /v1/chat endpoint requires Authorization: Bearer <token>; /health exposes provider health metadata.

## API contract

POST /v1/chat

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

The optional compact history field lets the bot provide its current context without duplicating persisted context. When it is supplied, the agent uses it as the request context.

## Provider fallback order

1. Primary Ollama model.
2. Optional Ollama fallback model.
3. Optional llama.cpp OpenAI-compatible server.
4. Optional LM Studio OpenAI-compatible server.

A provider is included only when configured. The current inference foundation is an open-weight model hosted by us; it is not a model trained from scratch. Custom pretraining and fine-tuning are separate research pipelines.

## Vercel Container Runtime

The Vercel project is configured with the container framework and uses Dockerfile.vercel. That image contains:

- Node.js 24 and the OCARLIZ HTTP API.
- A CPU-only Ollama runtime.
- The qwen2.5:0.5b model pre-pulled during image build, so normal container startup does not need to fetch model weights.
- Ollama bound to 127.0.0.1:11434; only the authenticated Node API is exposed on the Vercel HTTP port.

Required Vercel Production environment variable:

- OCARLIZ_API_TOKEN: an encrypted random secret of at least 32 characters.

Container defaults are HOST=0.0.0.0, PORT=80, OLLAMA_MODEL=qwen2.5:0.5b, and a single loaded model / inference slot. These defaults are deliberately conservative for the current Hobby account. Vercel's current Hobby Function/Container limits are 2 GB RAM, 1 vCPU, and up to 300 seconds per request. The 0.5B model is a resource-constrained baseline; larger models such as 3B are not configured for this deployment.

Vercel container instances can scale down when idle and their local filesystem is not durable. The runtime therefore writes its optional JSONL memory under /tmp; this must not be treated as durable storage. OCARLIZ BOT should continue sending its recent history with each request. A durable cross-instance memory store requires an external database or object store.

The container does not run Docker Compose. Ollama and the Node API are started as two processes inside the same Vercel container; the Ollama HTTP port remains private.

## OCARLIZ BOT connection

Set these private environment variables on the bot host:

- OCARLIZ_AI_URL=https://ocarliz-ai.vercel.app
- OCARLIZ_AI_TOKEN: the same secret as OCARLIZ_API_TOKEN on the AI server.

The bot tries the remote OCARLIZ AI API first, then retains its configured local provider fallback if the remote service cannot be reached.

## Security

Do not commit .env, data/, user memory, API tokens, or model files. Use HTTPS for external traffic. Keep the Ollama endpoint private and protect the public chat endpoint with a long random bearer token. Apply request limits and monitor inference latency and resource usage.
