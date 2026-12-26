import crypto from 'node:crypto';

export const DEFAULT_BASE_URL = (process.env.API_CANVAS_BASE_URL || 'https://api.apihuabu.cc').replace(/\/$/, '');
const TERMINAL = new Set(['completed', 'failed', 'interrupted', 'review']);

export class ApiCanvasClient {
  constructor({ apiKey = process.env.API_CANVAS_KEY, baseUrl = DEFAULT_BASE_URL } = {}) {
    this.apiKey = String(apiKey || '').trim();
    this.baseUrl = String(baseUrl || DEFAULT_BASE_URL).replace(/\/$/, '');
  }

  requireKey() {
    if (!this.apiKey) {
      throw new Error('Missing API_CANVAS_KEY environment variable. Create an API key at https://apihuabu.cc/?lang=en');
    }
    return this.apiKey;
  }

  async request(method, reqPath, body) {
    const key = this.requireKey();
    const headers = { Authorization: `Bearer ${key}` };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${this.baseUrl}${reqPath}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || data.message || `HTTP ${res.status} on ${method} ${reqPath}`);
    }
    return data;
  }

  async listModels({ kind = 'all', status = 'all', keyword = '', limit = 30 } = {}) {
    const qs = new URLSearchParams();
    if (kind && kind !== 'all') qs.set('kind', kind);
    if (status && status !== 'all') qs.set('status', status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await this.request('GET', `/v1/models${suffix}`);
    let items = Array.isArray(res.data) ? res.data : [];
    const kw = String(keyword || '').trim().toLowerCase();
    if (kw) {
      items = items.filter((m) =>
        `${m.id || ''} ${m.name || ''} ${m.group || ''} ${m.groupKey || ''}`.toLowerCase().includes(kw)
      );
    }
    const maxItems = Math.max(1, Math.min(100, Number(limit) || 30));
    return {
      totalMatched: items.length,
      items: items.slice(0, maxItems).map((m) => ({
        id: m.id,
        name: m.name,
        kind: m.kind,
        group: m.group || '',
        priceNote: m.priceNote || '',
        status: m.modelStatus?.level || 'unknown',
      })),
    };
  }

  async quote(payload) {
    return this.request('POST', '/v1/quote', payload);
  }

  async submit(endpoint, payload) {
    const body = { ...payload };
    if (!body.requestKey) body.requestKey = `mcp-${crypto.randomBytes(8).toString('hex')}`;
    return this.request('POST', endpoint, body);
  }

  async getTask(taskId, { includeDownloadUrls = true } = {}) {
    const task = await this.request('GET', `/v1/tasks/${encodeURIComponent(taskId)}`);
    if (includeDownloadUrls && task.status === 'completed' && Array.isArray(task.outputs) && task.outputs.length) {
      const downloads = [];
      for (const out of task.outputs) {
        if (!out?.assetId) continue;
        try {
          const dl = await this.request('POST', `/v1/assets/${encodeURIComponent(out.assetId)}/download`, {});
          downloads.push({ assetId: out.assetId, kind: out.kind || 'file', url: dl.url });
        } catch (err) {
          downloads.push({ assetId: out.assetId, kind: out.kind || 'file', error: err.message });
        }
      }
      return { ...task, downloads };
    }
    return task;
  }

  async waitForTask(taskId, { pollIntervalMs = 4000, timeoutMs = 300000 } = {}) {
    const deadline = Date.now() + Math.max(5000, Number(timeoutMs) || 300000);
    while (Date.now() < deadline) {
      const res = await fetch(`${this.baseUrl}/v1/tasks/${encodeURIComponent(taskId)}`, {
        headers: { Authorization: `Bearer ${this.requireKey()}` },
      });
      if (res.status === 429) {
        const waitSec = Math.max(2, Number(res.headers.get('Retry-After') || 4));
        await new Promise((r) => setTimeout(r, waitSec * 1000));
        continue;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status} polling task ${taskId}`);
      if (TERMINAL.has(data.status)) {
        return this.getTask(taskId, { includeDownloadUrls: true });
      }
      await new Promise((r) => setTimeout(r, pollIntervalMs));
    }
    return { id: taskId, status: 'processing', note: 'Still running; call apicanvas_get_task to continue checking.' };
  }
}
