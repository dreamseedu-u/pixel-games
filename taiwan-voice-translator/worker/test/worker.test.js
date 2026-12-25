import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const ORIGIN = 'https://dreamseedu-u.github.io';
const env = { GEMINI_API_KEY: 'k', ALLOWED_ORIGINS: ORIGIN };
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const item = { zh: '珍珠奶茶', price: '$60', sure: true, kind: 'menu', ko: '버블 밀크티', note: '' };
const ok = (items, finishReason = 'STOP') => Response.json({ candidates: [{ finishReason, content: { parts: [{ text: JSON.stringify({ items }) }] } }] });
const fail = (status, message) => Response.json({ error: { code: status, message } }, { status });
function mock(...answers) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ model: url.match(/models\/([^:]+)/)[1], body: JSON.parse(init.body), headers: init.headers });
    return answers[Math.min(calls.length, answers.length) - 1]();
  };
  return calls;
}
const post = (body, { origin = ORIGIN, e = env } = {}) => worker.fetch(new Request('https://w.dev/translate', {
  method: 'POST', headers: { origin }, body: typeof body === 'string' ? body : JSON.stringify(body)
}), e);
const image = { image: { mime: 'image/jpeg', data: 'AAAA' } };

test('사진을 번역해 돌려주고 키는 헤더로만 보낸다', async () => {
  const calls = mock(() => ok([item]));
  const res = await post(image);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('access-control-allow-origin'), ORIGIN);
  assert.deepEqual((await res.json()).items, [item]);
  assert.equal(calls[0].headers['x-goog-api-key'], 'k');
  assert.equal(calls[0].body.contents[0].parts[0].inlineData.data, 'AAAA');
});

test('한도 초과·잘린 답이면 다음 모델로 넘어간다', async () => {
  const calls = mock(() => fail(429, 'quota'), () => ok([item], 'MAX_TOKENS'), () => ok([item]));
  const out = await (await post(image)).json();
  assert.deepEqual(calls.map((c) => c.model), ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.5-flash-lite']);
  assert.equal(out.model, 'gemini-3.5-flash-lite');
});

test('모든 모델 한도가 차면 quota', async () => {
  mock(() => fail(429, 'quota'));
  const res = await post(image);
  assert.equal(res.status, 429);
  assert.equal((await res.json()).error, 'quota');
});

test('키·지역 오류는 다른 모델을 시도하지 않는다', async () => {
  for (const [msg, code] of [['API key not valid. Please pass a valid API key.', 'bad_key'], ['User location is not supported for the API use.', 'location']]) {
    const calls = mock(() => fail(400, msg));
    assert.equal((await (await post(image)).json()).error, code);
    assert.equal(calls.length, 1);
  }
});

test('다른 사이트·잘못된 입력·과다 요청은 Gemini를 부르지 않는다', async () => {
  const calls = mock(() => ok([item]));
  assert.equal((await post(image, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await post('{')).status, 400);
  assert.equal((await post({ image: { mime: 'text/html', data: 'AAAA' } })).status, 400);
  assert.equal((await post(image, { e: { ...env, LIMITER: { limit: async () => ({ success: false }) } } })).status, 429);
  assert.equal((await (await post(image, { e: { ALLOWED_ORIGINS: ORIGIN } })).json()).error, 'no_key');
  assert.equal(calls.length, 0);
});
