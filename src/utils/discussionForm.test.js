import test from 'node:test';
import assert from 'node:assert/strict';
import { discussionForm, serializeDiscussion } from './discussionForm.js';
const valid = () => ({ ...discussionForm(), title: '등심 vs 안심', options: [{ title: '등심', description: '', imageUrl: '' }, { title: '안심', description: '', imageUrl: '' }] });
test('2~10개 선택지를 저장하고 1개·11개·중복 이름을 거부한다', () => {
  for (const length of [2, 10]) {
    const form = { ...valid(), options: Array.from({ length }, (_, i) => ({ title: `선택 ${i}`, description: '', imageUrl: '' })) };
    assert.equal(serializeDiscussion(form).options.length, length);
  }
  for (const length of [1, 11]) assert.throws(() => serializeDiscussion({ ...valid(), options: Array.from({ length }, (_, i) => ({ title: `${i}`, description: '' })) }), /2~10/);
  assert.throws(() => serializeDiscussion({ ...valid(), options: [{ title: '등심', description: '' }, { title: '등심 ', description: '' }] }), /중복/);
});
test('기존 선택지 ID·버전을 유지하고 관리자 조회 전용 필드를 요청에 넣지 않는다', () => {
  const form = { ...valid(), id: 3, version: 2, voteCount: 5, options: [{ id: 1, title: '등심', description: '설명', voteCount: 3, _key: 'one' }, { id: 2, title: '안심', description: '', voteCount: 2 }] };
  const data = serializeDiscussion(form);
  assert.equal(data.version, 2); assert.equal(data.options[0].id, 1); assert.equal(data.options[0].imageUrl, null);
  assert.equal('voteCount' in data, false); assert.equal('_key' in data.options[0], false); assert.equal('voteCount' in data.options[0], false);
});
test('말풍선·공개 설정·사진·기간을 유지하며 잘못된 기간을 거부한다', () => {
  const form = { ...valid(), cardImageUrl: 'https://example.com/transparent.png', photoUrls: ['https://example.com/photo.jpg'], published: true, mascotMessage: '골라주세요', votedMascotMessage: '고마워요' };
  const data = serializeDiscussion(form);
  assert.equal(data.cardImageUrl, form.cardImageUrl); assert.equal(data.mascotMessage, '골라주세요'); assert.equal(data.votedMascotMessage, '고마워요'); assert.equal(data.published, true);
  assert.throws(() => serializeDiscussion({ ...form, endsAt: form.startsAt }), /종료일/);
  assert.throws(() => serializeDiscussion({ ...form, startsAt: 'bad' }), /종료일/);
});

test('투표 중 추가한 선택지는 새 ID 없이 보내고 기존 ID·이름·버전을 유지한다', () => {
  const form = { ...valid(), id: 20, version: 3, voteCount: 12, options: [{ id: 55, title: '찍먹', description: '' }, { id: 56, title: '부먹', description: '' }, { _key: 'new', title: '따로 먹기', description: '새 선택지', imageUrl: '' }] };
  const data = serializeDiscussion(form);
  assert.deepEqual(data.options.slice(0, 2).map(option => ({ id: option.id, title: option.title })), [{ id: 55, title: '찍먹' }, { id: 56, title: '부먹' }]);
  assert.equal(data.options[2].title, '따로 먹기'); assert.equal('id' in data.options[2], false); assert.equal('_key' in data.options[2], false); assert.equal(data.version, 3);
});
