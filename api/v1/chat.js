import { chatHandler } from '../../lib/vercel-proxy.js';

export default function handler(req, res) {
  return chatHandler(req, res);
}
