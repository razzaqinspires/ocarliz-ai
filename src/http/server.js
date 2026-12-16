import { createServer } from 'node:http';
export function createApiServer({ agent, providerManager, token, host, port }) {
  return createServer(async (req, res) => {
    const send = (status, data) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(data)); };
    if (req.method === 'GET' && req.url === '/health') return send(200, { ok: true, service: 'ocarliz-ai', providers: await providerManager.health() });
    if (req.method !== 'POST' || req.url !== '/v1/chat') return send(404, { error: 'not_found' });
    if (!token || req.headers.authorization !== `Bearer ${token}`) return send(401, { error: 'unauthorized' });
    let raw = ''; for await (const chunk of req) { raw += chunk; if (raw.length > 32768) return send(413, { error: 'payload_too_large' }); }
    try { const body = JSON.parse(raw || '{}'); const result = await agent.respond({ userId: body.userId, message: body.message, systemPrompt: body.systemPrompt }); return send(200, { ok: true, ...result }); }
    catch (error) { return send(503, { ok: false, error: 'inference_unavailable', detail: error.message, failures: error.failures || [] }); }
  }).listen(port, host, () => process.stdout.write(`OCARLIZ AI listening on http://${host}:${port}\n`));
}
