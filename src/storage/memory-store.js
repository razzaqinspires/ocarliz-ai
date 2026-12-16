import { mkdir, readFile, appendFile } from 'node:fs/promises';
import { dirname } from 'node:path';
export class JsonlMemoryStore {
  constructor(file) { this.file = file; this.locks = new Map(); }
  async append(userId, message) {
    const line = JSON.stringify({ userId: String(userId), ...message, at: new Date().toISOString() }) + '\n';
    const previous = this.locks.get(userId) || Promise.resolve();
    const next = previous.then(async () => { await mkdir(dirname(this.file), { recursive: true }); await appendFile(this.file, line, { encoding: 'utf8', mode: 0o600 }); });
    this.locks.set(userId, next.catch(() => {})); await next;
  }
  async get(userId, limit = 16) {
    try { const raw = await readFile(this.file, 'utf8'); return raw.split('\n').filter(Boolean).flatMap(line => { try { const row = JSON.parse(line); return row.userId === String(userId) ? [{ role: row.role, content: row.content }] : []; } catch { return []; } }).slice(-limit); }
    catch (error) { if (error.code === 'ENOENT') return []; throw error; }
  }
}
