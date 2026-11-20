import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { readFile } from 'node:fs/promises';
import handler from '../../api/share.js';
const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });
const post = { id: 42, title: '자유 게시판 글', summary: '본문 요약', category: '질문', photoUrls: ['https://example.com/photo.jpg'] };
async function run(ref = '42') {
  const output = { headers: {} };
  await handler({ query: { type: 'question', ref } }, {
    setHeader(k,v) { output.headers[k] = v; },
    status(code) { output.status = code; return this; }, send(body) { output.body = body; },
  });
  return output;
}
test('공유 HTML은 전용 API·사진·본문 요약·앱 링크·설치 안내를 사용한다', async () => {
  const calls=[]; globalThis.fetch=async url=>{calls.push(url);return new Response(JSON.stringify({data:post}));};
  const r=await run(); assert.equal(r.status,200);
  assert.equal(new URL(calls[0]).pathname,'/api/v1/community/share/questions/42');
  assert.match(r.body,/href="katsumap:\/\/question\/42"/);
  assert.match(r.body,/property="og:description" content="본문 요약"/);
  assert.match(r.body,/property="og:image" content="https:\/\/example.com\/photo.jpg"/);
  assert.match(r.body,/앱에서 게시글 보기/); assert.match(r.body,/apps\.apple\.com/);
  assert.equal(r.headers['Cache-Control'],'no-store, max-age=0, must-revalidate');
});
test('잘못된 ID는 외부 조회 전에 차단한다', async () => {
  globalThis.fetch=async()=>{throw new Error('Must not fetch');};
  for(const id of ['0','2147483648','42abc','1.5']) assert.equal((await run(id)).status,404);
});
test('숨김·삭제·구서버의 404와 장애를 분리하고 내부 오류를 노출하지 않는다', async () => {
  for(const status of [404,503]) {
    globalThis.fetch=async()=>new Response('internal',{status});
    const r=await run(); assert.equal(r.status,status); assert.ok(!r.body.includes('internal'));
  }
  for(const data of [null,{...post,id:99},{...post,summary:null}]) {
    globalThis.fetch=async()=>new Response(JSON.stringify({data})); assert.equal((await run()).status,404);
  }
});
test('제목·요약은 escape하고 비정상 사진 주소는 사용하지 않는다', async()=>{
  globalThis.fetch=async()=>new Response(JSON.stringify({data:{...post,title:'<script>alert(1)</script>',summary:'<img onerror="bad">',photoUrls:['javascript:bad']}}));
  const r=await run(); assert.equal(r.status,200); assert.match(r.body,/&lt;script&gt;/); assert.ok(!r.body.includes('<script>alert(1)')); assert.ok(!r.body.includes('javascript:bad'));
});
test('공유 주소는 SPA보다 먼저 연결하고 기존 공유 주소를 유지한다',async()=>{
  const c=JSON.parse(await readFile(new URL('../../vercel.json',import.meta.url),'utf8'));
  const i=c.rewrites.findIndex(r=>r.source==='/q/:ref');assert.ok(i>=0&&i<c.rewrites.findIndex(r=>r.source==='/(.*)'));
  assert.equal(c.rewrites[i].destination,'/api/share?type=question&ref=:ref');
  assert.equal(c.rewrites.find(r=>r.source==='/c/:ref').destination,'/api/share?type=community&ref=:ref');
});
