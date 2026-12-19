import { timingSafeEqual } from 'node:crypto';

function send(res, status, payload) {
  return res.status(status).setHeader('cache-control', 'no-store').json(payload);
}

function validBearer(header, token) {
  if (!token || typeof header !== 'string') return false;
  const expected = Buffer.from('Bearer ' + token);
  const actual = Buffer.from(header);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function upstreamBaseUrl() {
  const value = String(process.env.OCARLIZ_UPSTREAM_URL || '').trim().replace(/\/+$/, '');
  if (!value) return '';
  const parsed = new URL(value);
  if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
    throw new Error('OCARLIZ_UPSTREAM_URL must use HTTPS.');
  }
  return value;
}

export async function healthHandler(_req, res) {
  let base;
  try {
    base = upstreamBaseUrl();
  } catch {
    return send(res, 500, { ok: false, service: 'ocarliz-ai-gateway', error: 'invalid_upstream_configuration' });
  }
  if (!base) {
    return send(res, 200, { ok: true, service: 'ocarliz-ai-gateway', upstreamConfigured: false, inferenceReady: false });
  }
  try {
    const response = await fetch(base + '/health', { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return send(res, 503, { ok: false, service: 'ocarliz-ai-gateway', upstreamConfigured: true, inferenceReady: false });
    const health = await response.json().catch(() => ({}));
    const inferenceReady = Array.isArray(health.providers) && health.providers.some(provider => provider?.available === true);
    return send(res, 200, {
      ok: true,
      service: 'ocarliz-ai-gateway',
      upstreamConfigured: true,
      upstreamReachable: true,
      inferenceReady
    });
  } catch {
    return send(res, 503, { ok: false, service: 'ocarliz-ai-gateway', upstreamConfigured: true, upstreamReachable: false, inferenceReady: false });
  }
}

export async function chatHandler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('allow', 'POST');
    return send(res, 405, { ok: false, error: 'method_not_allowed' });
  }

  const token = String(process.env.OCARLIZ_API_TOKEN || '');
  if (!token) return send(res, 503, { ok: false, error: 'gateway_auth_not_configured' });
  if (!validBearer(req.headers.authorization, token)) {
    return send(res, 401, { ok: false, error: 'unauthorized' });
  }

  let base;
  try {
    base = upstreamBaseUrl();
  } catch {
    return send(res, 500, { ok: false, error: 'invalid_upstream_configuration' });
  }
  if (!base) return send(res, 503, { ok: false, error: 'upstream_not_configured' });

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const userId = String(body.userId || '').trim();
  const message = String(body.message || '').trim();
  if (!userId || userId.length > 200) return send(res, 400, { ok: false, error: 'invalid_user_id' });
  if (!message) return send(res, 400, { ok: false, error: 'message_required' });
  if (message.length > 12000) return send(res, 413, { ok: false, error: 'message_too_large' });

  try {
    const response = await fetch(base + '/v1/chat', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer ' + token
      },
      body: JSON.stringify({
        userId,
        message,
        systemPrompt: typeof body.systemPrompt === 'string' ? body.systemPrompt.slice(0, 10000) : undefined,
        history: Array.isArray(body.history) ? body.history.slice(-16) : undefined
      }),
      signal: AbortSignal.timeout(120000)
    });
    const payload = await response.json().catch(() => ({ ok: false, error: 'invalid_upstream_response' }));
    return send(res, response.status, payload);
  } catch {
    return send(res, 502, { ok: false, error: 'upstream_unavailable' });
  }
}
