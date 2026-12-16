# OCARLIZ AI

Independent AI runtime for the OCARLIZ ecosystem. This repository owns conversational orchestration, context selection, per-user JSONL memory, a local model-provider adapter, and an authenticated HTTP API. The WhatsApp bot is a separate client.

## Architecture
- `OcarLizAgent`: validation, prompt assembly, context selection, response orchestration.
- `OllamaProvider`: local open-weight inference; no hosted API key required.
- `JsonlMemoryStore`: append-only conversation journal.
- HTTP API: `GET /health`, authenticated `POST /v1/chat`.

This is an independently assembled AI application, not a claim that a foundation model was trained from random initialization. The first inference backend is a locally hosted open-weight model. Training a tokenizer and foundation model requires a separate dataset, evaluation, and GPU training pipeline.

## Setup
Node.js 22+, Ollama, then:
```bash
cp .env.example .env
ollama pull qwen2.5:3b
npm start
```
Set a long random `OCARLIZ_API_TOKEN`. Keep the API on a private network or behind TLS, authentication, and rate limiting.

## API
`POST /v1/chat` with `Authorization: Bearer <token>` and JSON `{\"userId\":\"user-123\",\"message\":\"Hello\"}`.

## Roadmap
Tokenizer/dataset pipeline, evaluation harness, retrieval memory, fine-tuning experiments, streaming, observability, and multi-worker inference.
