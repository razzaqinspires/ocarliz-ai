import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';

function authorized(header, token) {
  if (!token || typeof header !== 'string') return false;
  const expected = Buffer.from('Bearer ' + token);
  const received = Buffer.from(header);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export function createApiServer({ agent, providerManager, token, host, port }) {
  return createServer(async (req, res) => {
    const send = (status, data) => {
      res.writeHead(status, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff'
      });
      res.end(JSON.stringify(data));
    };

    // Vercel Container Runtime may forward the container invocation at the
    // root path. Accept the method-specific root route as well as local paths.
    const requestPath = String(req.url || '/').split('?')[0];
    if (req.method === 'GET' && (requestPath === '/health' || requestPath === '/')) {
      return send(200, { ok: true, service: 'ocarliz-ai', providers: await providerManager.health() });
    }
    if (req.method !== 'POST' || (requestPath !== '/v1/chat' && requestPath !== '/')) {
      return send(404, { error: 'not_found' });
    }
    if (!authorized(req.headers.authorization, token)) {
      return send(401, { error: 'unauthorized' });
    }

    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (Buffer.byteLength(raw, 'utf8') > 32768) return send(413, { error: 'payload_too_large' });
    }

    try {
      const body = JSON.parse(raw || '{}');
      const userId = String(body.userId ?? '').trim();
      const message = String(body.message ?? '').trim();
      if (!userId || userId.length > 200) return send(400, { error: 'invalid_user_id' });
      if (!message) return send(400, { error: 'message_required' });
      if (message.length > 12000) return send(413, { error: 'message_too_large' });

      const history = Array.isArray(body.history)
        ? body.history
            .filter(item => ['user', 'assistant'].includes(item?.role) && typeof item.content === 'string')
            .slice(-16)
            .map(item => ({ role: item.role, content: item.content.slice(0, 3000) }))
        : undefined;
      const result = await agent.respond({
        userId,
        message,
        systemPrompt: typeof body.systemPrompt === 'string' ? body.systemPrompt.slice(0, 10000) : undefined,
        history
      });
      return send(200, { ok: true, ...result });
    } catch (error) {
      process.stderr.write('[OCARLIZ AI] Chat request failed: ' + String(error?.message || 'unknown error').slice(0, 240) + '\n');
      return send(503, { ok: false, error: 'inference_unavailable' });
    }
  }).listen(port, host, () => process.stdout.write(`OCARLIZ AI listening on http://${host}:${port}\n`));
}
