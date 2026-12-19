import { healthHandler } from '../lib/vercel-proxy.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('allow', 'GET');
    return res.status(405).setHeader('cache-control', 'no-store').json({ ok: false, error: 'method_not_allowed' });
  }
  return healthHandler(req, res);
}
