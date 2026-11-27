import test from 'node:test';
import assert from 'node:assert/strict';
import { setDiscussionVisibility } from './discussionVisibility.js';
import { DISCUSSION_ROOT } from './discussionForm.js';
const topic = () => ({ id: 20, version: 8, title: '소스 취향', subtitle: '한 표 골라주세요', body: '본문', cardImageUrl: 'https://example.com/card.png', photoUrls: ['https://example.com/photo.png'], mascotMessage: '골라요', votedMascotMessage: '고마워요', startsAt: '2026-11-25T00:00:23.123Z', endsAt: '2026-12-02T14:13:26.842Z', published: false, voteCount: 12, options: [{ id: 55, title: '찍먹', description: '바삭하게', imageUrl: 'https://example.com/one.png', voteCount: 5 }, { id: 56, title: '부먹', description: '촉촉하게', imageUrl: null, voteCount: 7 }] });
test('최신 상세 버전으로 공개하고 기존 내용·선택지·기간의 초와 밀리초를 보존한다', async () => {
  const row = topic(), calls = [];
  const api = { get: async url => { assert.equal(url, `${DISCUSSION_ROOT}/20`); return { data: { data: row } }; }, put: async (url, payload) => { calls.push({ url, payload }); return { data: { data: { ...row, published: true, version: 9 } } }; } };
  const result = await setDiscussionVisibility(api, 20, true);
  assert.equal(result.published, true); assert.equal(calls.length, 1);
  const payload = calls[0].payload;
  assert.equal(payload.version, 8); assert.equal(payload.startsAt, row.startsAt); assert.equal(payload.endsAt, row.endsAt);
  for (const key of ['title', 'subtitle', 'body', 'cardImageUrl', 'photoUrls', 'mascotMessage', 'votedMascotMessage']) assert.deepEqual(payload[key], row[key]);
  assert.deepEqual(payload.options.map(option => option.id), [55, 56]); assert.equal('voteCount' in payload, false);
  assert.equal(row.published, false);
});
test('이미 원하는 상태면 중복 저장하지 않고 비공개 전환도 기존 API를 사용한다', async () => {
  let puts = 0; const row = topic();
  const api = { get: async () => ({ data: row }), put: async (_, data) => { puts++; assert.equal(data.published, false); return { data: { ...row, published: false } }; } };
  await setDiscussionVisibility(api, 20, false); assert.equal(puts, 0);
  row.published = true;
  await setDiscussionVisibility(api, 20, false); assert.equal(puts, 1);
});
test('조회 실패 시 저장하지 않고 버전 충돌·저장 실패를 호출부에 전달한다', async () => {
  let puts = 0;
  const offline = new Error('조회 실패');
  await assert.rejects(setDiscussionVisibility({ get: async () => { throw offline; }, put: async () => { puts++; } }, 20, true), error => error === offline);
  assert.equal(puts, 0);
  const conflict = Object.assign(new Error('다른 관리자가 수정했습니다'), { response: { status: 409 } });
  await assert.rejects(setDiscussionVisibility({ get: async () => ({ data: topic() }), put: async () => { throw conflict; } }, 20, true), error => error === conflict);
});
