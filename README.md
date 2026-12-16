# OCARLIZ AI

Independent AI service for the OCARLIZ ecosystem. The AI server owns model inference, provider selection/fallback, conversation memory, and the authenticated HTTP API. OCARLIZ BOT is a separate client.

## Architecture
- Ollama local inference (no API key) with ordered fallback models.
- Optional local OpenAI-compatible endpoints such as llama.cpp server and LM Studio.
- Provider manager tries configured providers in order and reports per-provider health.
- Per-user JSONL memory stays in this repository, not in the WhatsApp bot database.
- Authenticated `POST /v1/chat` and public non-sensitive `GET /health`.

## Run
Node.js 22+, Ollama installed and running:
```bash
npm install
cp .env.example .env
ollama pull qwen2.5:3b
ollama pull llama3.2:3b
npm start
```
Generate a long random token and set the same value in `OCARLIZ_API_TOKEN` here and `AI_API_TOKEN` in OCARLIZ BOT. Keep this API on a private network or behind TLS and a reverse proxy.

## Provider fallback order
1. Primary Ollama model.
2. Optional Ollama fallback model.
3. Optional llama.cpp OpenAI-compatible server.
4. Optional LM Studio OpenAI-compatible server.

A provider is included only when configured. The AI service does not silently claim a model is trained from scratch: the current inference foundation is an open-weight model hosted locally. Custom tokenizer/model training and fine-tuning are separate future research pipelines.

## API
`POST /v1/chat` with `Authorization: Bearer <token>` and JSON `{"userId":"user-123","message":"Hello","userName":"Guest"}`.

## Security
Do not commit `.env`, `data/`, user memory, or secrets. Bind to localhost/private interface unless protected by HTTPS, authentication, and rate limiting.
