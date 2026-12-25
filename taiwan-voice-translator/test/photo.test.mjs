import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitPrice, layout } from '../ocr/ocr.js';
import { translateMenu, dishHint } from '../menu.js';

const word = (text, cx, cy, w, h = 40, angle = 0) => ({ text, score: 0.99, box: { cx, cy, w, h, angle }, vertical: h > w * 1.5 });

test('이름 뒤에 붙은 금액을 나눈다', () => {
  assert.deepEqual(splitPrice('牛肉麵180'), { zh: '牛肉麵', price: '180' });
  assert.deepEqual(splitPrice('滷肉飯 小35 大50'), { zh: '滷肉飯', price: '小 35 / 大 50' });
  assert.deepEqual(splitPrice('營業時間11:00-20:30'), { zh: '營業時間11:00-20:30', price: '' });
});

test('기울어진 두 단 메뉴판에서도 금액이 제 이름에 붙는다', () => {
  const a = 0.1, at = (x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const put = (t, x, y, w) => word(t, ...at(x, y), w, 40, a);
  const out = layout([put('60', 400, 0, 50), put('珍珠奶茶', 100, 0, 160), put('45', 900, 0, 50), put('雞肉飯', 600, 0, 120), put('75', 400, 90, 50), put('蚵仔煎', 80, 90, 120)]);
  assert.deepEqual(out.map((l) => [l.zh, l.price]), [['珍珠奶茶', '60'], ['雞肉飯', '45'], ['蚵仔煎', '75']]);
});

test('세로쓰기는 오른쪽 줄부터 읽는다', () => {
  assert.deepEqual(layout([word('牛肉麵', 100, 200, 60, 240), word('滷肉飯', 300, 200, 60, 240)]).map((l) => l.zh), ['滷肉飯', '牛肉麵']);
});

test('메뉴 사전', () => {
  assert.equal(translateMenu('魯肉飯').ko, '루러우판(돼지고기 조림 덮밥)');
  assert.equal(translateMenu('黑糖珍珠奶茶').ko, '흑당 버블 밀크티');
  assert.equal(translateMenu('蔥油餅加蛋').ko, '총유빙(파전병) + 달걀 추가');
  assert.deepEqual(translateMenu('半糖少冰'), { ko: '당도 50% · 얼음 적게', note: '', menu: false });
  assert.equal(translateMenu('營業時間 11:00-20:30').ko, '영업시간 11:00-20:30');
  assert.equal(translateMenu('往淡水信義線'), null);
  assert.match(dishHint('店長推薦滷肉飯').note, /^滷肉飯 = /);
});
