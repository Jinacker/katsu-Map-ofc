import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import handler from '../../api/share.js';

const ref = (15485863 + 71).toString(36);
const shop = { id: 71, name: '돈카츠 켄신', area: '도쿄', isKatsuHunterPick: true, imageUrl1: 'https://example.org/shop.jpg' };

async function preview(t, query, data) {
  const output = {};
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.endsWith('/hunter-content')) {
      return Response.json({ data: { shareCtaText: '{name} {stars}', feedShareCtaText: '{area} {nickname} 기록 보기' } });
    }
    output.path = new URL(url).pathname;
    return Response.json({ data });
  });
  await handler({ query }, {
    setHeader() {},
    status(code) { output.status = code; return this; },
    send(html) { output.html = html; },
  });
  assert.equal(output.status, 200);
  return output;
}

test('일본 가게는 전용 경로로 미리보기와 앱 상세를 연다', async t => {
  const config = JSON.parse(await readFile(new URL('../../vercel.json', import.meta.url), 'utf8'));
  assert.equal(config.rewrites.find(r => r.source === '/jr/:ref').destination, '/api/share?type=japan&ref=:ref');
  const { path, html } = await preview(t, { type: 'japan', ref }, shop);
  assert.equal(path, '/api/v1/restaurants/japan/71/share');
  assert.ok(html.includes('href="katsumap://japan/restaurant/71"'));
  assert.ok(html.includes('돈카츠 켄신 강력 추천'));
  assert.ok(html.includes(`property="og:url" content="https://katsu-map-ofc.vercel.app/jr/${ref}"`));
  assert.ok(html.includes(`property="og:image" content="${shop.imageUrl1}"`));
});

test('같은 번호의 한국 가게는 기존 주소와 별점을 유지한다', async t => {
  const { path, html } = await preview(t, { ref }, { name: '서울 카츠', isBest: true });
  assert.equal(path, '/api/v1/restaurants/71');
  assert.ok(html.includes(`href="katsumap://r/${ref}"`));
  assert.ok(html.includes('서울 카츠 별 3개'));
});

test('일본 피드는 기존 피드 링크에서 기록 사진과 지역을 보여준다', async t => {
  const noteRef = (32452843 + 12).toString(36);
  const { path, html } = await preview(t, { type: 'community', ref: noteRef }, {
    id: 12, japanRestaurantId: 71, restaurantName: shop.name, area: shop.area,
    photoUrl: 'https://example.org/note.jpg', user: { nickname: '여행자' },
  });
  assert.equal(path, '/api/v1/community/share/' + noteRef);
  assert.ok(html.includes(`href="katsumap://c/${noteRef}"`));
  assert.ok(html.includes('도쿄 여행자 기록 보기'));
  assert.ok(html.includes('property="og:image" content="https://example.org/note.jpg"'));
});
