#!/bin/sh
set -eu

export OLLAMA_HOST="${OLLAMA_HOST:-127.0.0.1:11434}"
export OLLAMA_KEEP_ALIVE="${OLLAMA_KEEP_ALIVE:-5m}"
export OLLAMA_NUM_PARALLEL="${OLLAMA_NUM_PARALLEL:-1}"
export OLLAMA_MAX_LOADED_MODELS="${OLLAMA_MAX_LOADED_MODELS:-1}"

OLLAMA_LOG=/tmp/ollama-runtime.log
ollama serve >"$OLLAMA_LOG" 2>&1 &
OLLAMA_PID=$!
API_PID=

cleanup() {
  if [ -n "$API_PID" ]; then
    kill -TERM "$API_PID" 2>/dev/null || true
    wait "$API_PID" 2>/dev/null || true
  fi
  kill -TERM "$OLLAMA_PID" 2>/dev/null || true
  wait "$OLLAMA_PID" 2>/dev/null || true
}
trap cleanup EXIT TERM INT

ready=0
for n in $(seq 1 45); do
  if ollama list >/dev/null 2>&1; then
    ready=1
    break
  fi
  if ! kill -0 "$OLLAMA_PID" 2>/dev/null; then
    cat "$OLLAMA_LOG" >&2
    exit 1
  fi
  sleep 1
done

if [ "$ready" -ne 1 ]; then
  cat "$OLLAMA_LOG" >&2
  exit 1
fi

MODEL="${OLLAMA_MODEL:-qwen2.5:0.5b}"
if ! ollama list | grep -Fq "$MODEL"; then
  ollama pull "$MODEL"
fi

export HOST="${HOST:-0.0.0.0}"
export PORT="${PORT:-80}"
node /app/src/runtime-server.js &
API_PID=$!
wait "$API_PID"
