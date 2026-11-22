import React, { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/axios';
import './QuestionsPage.css';
const ROOT = '/api/v1/admin/community/questions';
const unwrap = response => response.data?.data ?? response.data;
const DEFAULT_CATEGORIES = ['질문', '추천 요청', '취향 토론', '팁 공유'];
const message = error => typeof error?.response?.data?.message === 'string' ? error.response.data.message : '요청을 처리하지 못했습니다.';

export default function QuestionsPage() {
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [newCategory, setNewCategory] = useState('');
  const [categoryPending, setCategoryPending] = useState(false);
  const [categoryError, setCategoryError] = useState('');
  const categoryLock = useRef(false);
  const categoryVersion = useRef(0);
  const loadCategories = useCallback(async () => {
    const version = ++categoryVersion.current;
    try {
      const names = unwrap(await api.get(`${ROOT}/categories`));
      if (!Array.isArray(names)) throw new Error('Invalid categories');
      if (version === categoryVersion.current) { setCategories([...new Set([...DEFAULT_CATEGORIES, ...names])]); setCategoryError(''); }
    } catch { if (version === categoryVersion.current) setCategoryError('분류 태그를 불러오지 못했습니다. 서버 반영 후 다시 시도해주세요.'); }
  }, []);
  useEffect(() => { loadCategories(); return () => { categoryVersion.current++; }; }, [loadCategories]);
  const addCategory = async event => {
    event.preventDefault();
    const name = newCategory.trim();
    if (!name || categoryLock.current) return;
    categoryLock.current = true; setCategoryPending(true); setCategoryError('');
    try {
      const result = unwrap(await api.post(`${ROOT}/categories`, { name }));
      setCategories(previous => [...new Set([...previous, result.name])]);
      setNewCategory('');
      await loadCategories();
    } catch (cause) { setCategoryError(message(cause)); }
    finally { categoryLock.current = false; setCategoryPending(false); }
  };
  const [items, setItems] = useState([]), [total, setTotal] = useState(0), [page, setPage] = useState(1);
  const [category, setCategory] = useState(''), [status, setStatus] = useState('all');
  const [search, setSearch] = useState(''), [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false), [error, setError] = useState('');
  const [detail, setDetail] = useState(null), [detailLoading, setDetailLoading] = useState(false), [pending, setPending] = useState(false);
  const version = useRef(0), detailVersion = useRef(0);
  const load = useCallback(async () => {
    const current = ++version.current;
    setLoading(true); setError('');
    try {
      const data = unwrap(await api.get(ROOT, { params: { page, limit: 20, status, ...(category ? { category } : {}), ...(keyword ? { search: keyword } : {}) } }));
      if (current === version.current) { setItems(data.items || []); setTotal(data.total || 0); }
    } catch (cause) { if (current === version.current) setError(message(cause)); }
    finally { if (current === version.current) setLoading(false); }
  }, [page, category, status, keyword]);
  useEffect(() => { load(); return () => { version.current++; }; }, [load]);
  useEffect(() => () => { detailVersion.current++; }, []);
  const close = () => { detailVersion.current++; setDetail(null); setDetailLoading(false); };
  const open = async post => {
    const current = ++detailVersion.current;
    setDetail({ ...post, comments: [] }); setDetailLoading(true);
    try {
      const data = unwrap(await api.get(`${ROOT}/${post.id}`));
      if (current === detailVersion.current) setDetail(data);
    } catch (cause) { if (current === detailVersion.current) { close(); setError(message(cause)); } }
    finally { if (current === detailVersion.current) setDetailLoading(false); }
  };
  const moderate = async post => {
    const action = post.hiddenAt ? 'restore' : 'hide';
    if (pending || post.deletedAt || !window.confirm(`이 글을 ${post.hiddenAt ? '다시 공개' : '숨김 처리'}할까요?`)) return;
    setPending(true);
    try {
      await api.patch(`${ROOT}/${post.id}/${action}`);
      await load(); if (detail?.id === post.id) await open(post);
    } catch (cause) { setError(message(cause)); }
    finally { setPending(false); }
  };
  const editComment = async comment => {
    const content = window.prompt('댓글 내용 (최대 300자)', comment.content);
    if (content === null || pending) return;
    setPending(true);
    try { await api.patch(`${ROOT}/${detail.id}/comments/${comment.id}`, { content }); await open(detail); await load(); }
    catch (cause) { setError(message(cause)); }
    finally { setPending(false); }
  };
  const removeComment = async comment => {
    if (pending || !window.confirm('이 댓글을 삭제할까요? 답글은 유지됩니다.')) return;
    setPending(true);
    try { await api.delete(`${ROOT}/${detail.id}/comments/${comment.id}`); await open(detail); await load(); }
    catch (cause) { setError(message(cause)); }
    finally { setPending(false); }
  };
  return <main className="qboard-page">
    <header className="qboard-header">
      <div><h1>자유 게시판</h1><p>유저의 이야기와 댓글을 관리합니다 · 전체 {total.toLocaleString()}개</p></div>
      <div className="qboard-header-actions">
        <button className="qboard-button" type="button" aria-expanded={showCategoryManager} aria-controls="qboard-category-manager" onClick={() => setShowCategoryManager(open => !open)}>{showCategoryManager ? '태그 관리 닫기' : '태그 관리'}</button>
        <button className="qboard-button" type="button" onClick={() => { load(); loadCategories(); }} disabled={loading}>새로고침</button>
      </div>
    </header>
    <section id="qboard-category-manager" className="qboard-category-manager" aria-label="분류 태그 관리" hidden={!showCategoryManager}>
      <div className="qboard-category-heading"><h2>분류 태그</h2><p>추가한 태그는 앱의 게시판 필터와 글쓰기 분류에 표시됩니다.</p></div>
      <div className="qboard-category-list">{categories.map(name => <span className="qboard-category" key={name}>{name}</span>)}</div>
      <form className="qboard-category-form" onSubmit={addCategory}>
        <input aria-label="새 분류 태그" value={newCategory} onChange={event => setNewCategory(event.target.value)} maxLength={20} disabled={categoryPending} placeholder="새 태그 이름 (최대 20자)" />
        <button className="qboard-button primary" disabled={categoryPending || !newCategory.trim()}>{categoryPending ? '추가 중...' : '태그 추가'}</button>
      </form>
      {categoryError && <p className="qboard-error" role="alert">{categoryError}</p>}
    </section>
    <form onSubmit={event => { event.preventDefault(); setPage(1); setKeyword(search.trim()); }} className="qboard-toolbar">
      <div className="qboard-search">
        <input aria-label="게시글 검색" placeholder="제목·본문·작성자 검색" value={search} maxLength={100} onChange={event => setSearch(event.target.value)} />
        <button className="qboard-button primary" type="submit">검색</button>
      </div>
      <div className="qboard-selects">
        <label>분류<select aria-label="게시글 분류" value={category} onChange={event => { setPage(1); setCategory(event.target.value); }}><option value="">전체 분류</option>{categories.map(value => <option key={value}>{value}</option>)}</select></label>
        <label>상태<select aria-label="공개 상태" value={status} onChange={event => { setPage(1); setStatus(event.target.value); }}><option value="all">전체 상태</option><option value="visible">공개</option><option value="private">나만보기</option><option value="hidden">관리자 숨김</option><option value="deleted">사용자 삭제</option></select></label>
      </div>
    </form>
    {error && <p role="alert" className="qboard-error">{error}</p>}
    {loading ? <p role="status" className="qboard-state">게시글을 불러오는 중...</p> : items.length ? <div className="qboard-grid">
      {items.map(post => <article key={post.id} className={`qboard-card${post.hiddenAt ? ' is-hidden' : ''}`}>
        <header className="qboard-card-header">
          <div className="qboard-avatar">{post.user?.profilePhotoUrl ? <img src={post.user.profilePhotoUrl} alt="" /> : (post.user?.nickname || '익명').slice(0, 1)}</div>
          <div className="qboard-author"><strong>{post.user?.nickname || '익명'} <small>#{post.id}</small></strong><span>{new Date(post.createdAt).toLocaleString('ko-KR')}</span></div>
          <span className={`qboard-status ${post.deletedAt ? 'deleted' : post.hiddenAt ? 'hidden' : post.isPrivate ? 'deleted' : 'public'}`}>{post.deletedAt ? '사용자 삭제' : post.hiddenAt ? '관리자 숨김' : post.isPrivate ? '나만보기' : '공개'}</span>
        </header>
        <div className="qboard-card-body">
          <span className="qboard-category">{post.category}</span><h2>{post.title}</h2>
          <p className="qboard-excerpt">{post.body.slice(0, 200)}</p>
          {post.photoUrls.length > 0 && <div className="qboard-card-photos">{post.photoUrls.map((url, index) => <img key={`${url}-${index}`} src={url} alt={`첨부 사진 ${index + 1}`} />)}</div>}
        </div>
        <footer className="qboard-card-footer"><span>좋아요 <b>{post.likeCount}</b></span><span>댓글 <b>{post.commentCount}</b></span></footer>
        <div className="qboard-card-actions"><button className="qboard-button" onClick={() => open(post)}>상세·댓글 보기</button><button className={`qboard-button ${post.hiddenAt ? '' : 'danger'}`} disabled={pending || Boolean(post.deletedAt)} onClick={() => moderate(post)}>{post.hiddenAt ? '숨김 해제' : '숨김'}</button></div>
      </article>)}
    </div> : <p className="qboard-state">조건에 맞는 게시글이 없습니다.</p>}
    <nav className="qboard-pagination" aria-label="자유 게시판 페이지"><button className="qboard-button" disabled={page <= 1 || loading} onClick={() => setPage(value => value - 1)}>이전</button><span>{page} / {Math.max(1, Math.ceil(total / 20))}</span><button className="qboard-button" disabled={page * 20 >= total || loading} onClick={() => setPage(value => value + 1)}>다음</button></nav>
    {detail && <div className="qboard-backdrop" onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <section role="dialog" aria-modal="true" aria-label="게시글 상세" className="qboard-dialog">
        <header className="qboard-dialog-header"><h2>게시글 상세 <small>#{detail.id}</small></h2><button className="qboard-button" onClick={close}>닫기</button></header>
        {detailLoading ? <p role="status" className="qboard-state">상세를 불러오는 중...</p> : <div className="qboard-dialog-body">
          <div className="qboard-detail-meta"><span className="qboard-category">{detail.category}</span><span className={`qboard-status ${detail.deletedAt ? 'deleted' : detail.hiddenAt ? 'hidden' : detail.isPrivate ? 'deleted' : 'public'}`}>{detail.deletedAt ? '사용자 삭제' : detail.hiddenAt ? '관리자 숨김' : detail.isPrivate ? '나만보기' : '공개'}</span></div>
          <h3 className="qboard-detail-title">{detail.title}</h3>
          <p className="qboard-byline">{detail.user?.nickname || '익명'} · {new Date(detail.createdAt).toLocaleString('ko-KR')}</p>
          <p className="qboard-detail-copy">{detail.body}</p>
          <div className="qboard-detail-photos">{detail.photoUrls.map((url, index) => <a key={`${url}-${index}`} href={url} target="_blank" rel="noreferrer"><img src={url} alt={`첨부 사진 ${index + 1}`} /></a>)}</div>
          <div className="qboard-moderation"><button className={`qboard-button ${detail.hiddenAt ? '' : 'danger'}`} disabled={pending || Boolean(detail.deletedAt)} onClick={() => moderate(detail)}>{detail.hiddenAt ? '숨김 해제' : '글 숨김'}</button>{detail.deletedAt && <p>작성자가 삭제한 글은 복구할 수 없습니다.</p>}</div>
          <div className="qboard-comments-heading"><h3>댓글</h3><span>{detail.comments.length}개</span></div>
          {detail.comments.length ? detail.comments.map(comment => <div key={comment.id} className={`qboard-comment${comment.parentId ? ' is-reply' : ''}${comment.deletedAt ? ' is-deleted' : ''}`}>
            <div className="qboard-comment-header"><b>{comment.user?.nickname || '익명'}</b><span>#{comment.id} {comment.deletedAt && '· 삭제됨'}</span></div>
            <p>{comment.content}</p>
            <div className="qboard-comment-actions"><button className="qboard-button" disabled={pending || Boolean(comment.deletedAt)} onClick={() => editComment(comment)}>수정</button><button className="qboard-button danger" disabled={pending || Boolean(comment.deletedAt)} onClick={() => removeComment(comment)}>삭제</button></div>
          </div>) : <p className="qboard-state">댓글이 없습니다.</p>}
        </div>}
      </section>
    </div>}
  </main>;
}
