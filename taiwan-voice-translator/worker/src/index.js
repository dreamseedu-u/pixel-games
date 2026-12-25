/* 대만 번체 번역기 — 사진 번역 서버 (Cloudflare Workers)
 * Gemini 키를 서버에만 두고, 웹앱이 보낸 사진을 번역해 돌려줍니다. 사진은 저장하지 않습니다.
 */
import { translate, VisionError } from './vision.js';

const MAX_BODY = 8 * 1024 * 1024;
const MAX_TEXT = 4000;
const MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const STATUS = { bad_request: 400, too_large: 413, too_many: 429, quota: 429, bad_key: 500, no_key: 500, location: 502, network: 502, busy: 503 };

const list = (v) => String(v || '').split(',').map((s) => s.trim()).filter(Boolean);

function reply(status, data, cors) {
  return new Response(data === null ? null : JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...cors }
  });
}

function readInput(body) {
  const img = body && body.image;
  if (img && MIMES.includes(img.mime) && typeof img.data === 'string' && /^[A-Za-z0-9+/]+={0,2}$/.test(img.data)) {
    return { image: { mime: img.mime, data: img.data } };
  }
  if (body && typeof body.text === 'string' && body.text.trim()) return { text: body.text.trim().slice(0, MAX_TEXT) };
  throw new VisionError('bad_request');
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin') || '';
    const cors = { vary: 'Origin' };
    const allowed = list(env.ALLOWED_ORIGINS).includes(origin);
    if (allowed) {
      cors['access-control-allow-origin'] = origin;
      cors['access-control-allow-methods'] = 'POST, OPTIONS';
      cors['access-control-allow-headers'] = 'content-type';
      cors['access-control-max-age'] = '86400';
    }

    const { pathname } = new URL(request.url);
    if (request.method === 'GET' && pathname === '/') {
      return reply(200, { service: 'taiwan-photo-translate', keyReady: Boolean(env.GEMINI_API_KEY) }, cors);
    }
    if (pathname !== '/translate') return reply(404, { error: 'not_found' }, cors);
    if (!allowed) return reply(403, { error: 'forbidden' }, cors);
    if (request.method === 'OPTIONS') return reply(204, null, cors);
    if (request.method !== 'POST') return reply(405, { error: 'bad_request' }, cors);

    try {
      if (!env.GEMINI_API_KEY) throw new VisionError('no_key');
      if (env.LIMITER) {
        const { success } = await env.LIMITER.limit({ key: request.headers.get('cf-connecting-ip') || 'unknown' });
        if (!success) throw new VisionError('too_many');
      }
      if (Number(request.headers.get('content-length')) > MAX_BODY) throw new VisionError('too_large');
      const raw = await request.text();
      if (raw.length > MAX_BODY) throw new VisionError('too_large');
      let body;
      try { body = JSON.parse(raw); } catch (e) { throw new VisionError('bad_request'); }
      const out = await translate(readInput(body), { key: env.GEMINI_API_KEY.trim(), models: list(env.GEMINI_MODELS) });
      return reply(200, out, cors);
    } catch (e) {
      const code = e instanceof VisionError ? e.code : 'busy';
      console.error('translate failed:', code, e && e.message);
      return reply(STATUS[code] || 503, { error: code }, cors);
    }
  }
};
