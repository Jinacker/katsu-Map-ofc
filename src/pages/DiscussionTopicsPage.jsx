import React, { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/axios';
import { uploadImageToGCS } from '../api/gcs';
import { DISCUSSION_ROOT as ROOT, discussionForm, newDiscussionOption, serializeDiscussion } from '../utils/discussionForm';
import { setDiscussionVisibility } from '../utils/discussionVisibility';
import './QuestionsPage.css';
import './DiscussionTopicsPage.css';
const unwrap = response => response.data?.data ?? response.data;
const message = error => typeof error?.response?.data?.message === 'string' ? error.response.data.message : error?.message || '요청을 처리하지 못했습니다.';
function ImageField({ label, value, onChange, disabled, onBusy, onError, transparent = false, clearable = false }) {
  const upload = async event => {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    onBusy(1);
    try { onChange(await uploadImageToGCS(file, 'encyclopedia', { preserveTransparency: transparent })); }
    catch (error) { onError(message(error)); }
    finally { onBusy(-1); }
  };
  return <div className="topic-image-field"><label>{label}<input type="url" value={value || ''} placeholder="https:// 이미지 주소" onChange={event => onChange(event.target.value)} disabled={disabled} /></label>
    {value && <img src={value} alt={`${label} 미리보기`} />}
    {value && clearable && <button type="button" className="qboard-button danger" disabled={disabled} style={{ alignSelf: 'flex-start' }} onClick={() => onChange('')}>사진 삭제</button>}
    <label className="qboard-button">사진 업로드<input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={disabled} /></label>
  </div>;
}
export default function DiscussionTopicsPage() {
  const [items, setItems] = useState([]), [total, setTotal] = useState(0), [page, setPage] = useState(1), [search, setSearch] = useState(''), [keyword, setKeyword] = useState('');
  const [error, setError] = useState(''), [loading, setLoading] = useState(false), [pending, setPending] = useState(false), [uploads, setUploads] = useState(0);
  const [visibilityId, setVisibilityId] = useState(null);
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState(null), [selected, setSelected] = useState(null), [opinions, setOpinions] = useState([]), [opinionTotal, setOpinionTotal] = useState(0);
  const [opinionPage, setOpinionPage] = useState(1), [optionId, setOptionId] = useState(''), [opinionSearch, setOpinionSearch] = useState(''), [opinionKeyword, setOpinionKeyword] = useState(''), [opinionLoading, setOpinionLoading] = useState(false);
  const version = useRef(0), detailVersion = useRef(0), opinionVersion = useRef(0), saving = useRef(false);
  const busy = pending || uploads > 0;
  const onBusy = useCallback(delta => setUploads(value => value + delta), []);
  const load = useCallback(async () => {
    const request = ++version.current; setLoading(true);
    try { const data = unwrap(await api.get(ROOT, { params: { page, limit: 20, search: keyword } })); if (request === version.current) { setItems(data.items); setTotal(data.total); } }
    catch (cause) { if (request === version.current) { setItems([]); setError(message(cause)); } }
    finally { if (request === version.current) setLoading(false); }
  }, [page, keyword]);
  useEffect(() => { load(); return () => { version.current++; }; }, [load]);
  useEffect(() => () => { detailVersion.current++; opinionVersion.current++; }, []);
  const open = async (id, mode) => {
    const request = ++detailVersion.current; setPending(true); setError('');
    try {
      const data = unwrap(await api.get(`${ROOT}/${id}`));
      if (request !== detailVersion.current) return;
      if (mode === 'edit') { setForm(discussionForm(data)); setSelected(null); }
      else { setSelected(data); setForm(null); setOpinionPage(1); setOptionId(''); setOpinionSearch(''); setOpinionKeyword(''); }
    } catch (cause) { if (request === detailVersion.current) setError(message(cause)); }
    finally { if (request === detailVersion.current) setPending(false); }
  };
  const loadOpinions = useCallback(async () => {
    if (!selected) return;
    const request = ++opinionVersion.current; setOpinionLoading(true); setOpinions([]);
    try {
      const data = unwrap(await api.get(`${ROOT}/${selected.id}/opinions`, { params: { page: opinionPage, limit: 20, ...(optionId ? { optionId } : {}), search: opinionKeyword } }));
      if (request === opinionVersion.current) { setOpinions(data.items); setOpinionTotal(data.total); }
    } catch (cause) { if (request === opinionVersion.current) setError(message(cause)); }
    finally { if (request === opinionVersion.current) setOpinionLoading(false); }
  }, [selected, opinionPage, optionId, opinionKeyword]);
  useEffect(() => { loadOpinions(); return () => { opinionVersion.current++; }; }, [loadOpinions]);
  const change = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const changeOption = (key, field, value) => setForm(current => ({ ...current, options: current.options.map(option => option._key === key ? { ...option, [field]: value } : option) }));
  const save = async event => {
    event.preventDefault(); if (saving.current || busy) return;
    saving.current = true; setPending(true); setError('');
    try { const payload = serializeDiscussion(form); await (form.id ? api.put(`${ROOT}/${form.id}`, payload) : api.post(ROOT, payload)); setForm(null); await load(); }
    catch (cause) { setError(message(cause)); }
    finally { saving.current = false; setPending(false); }
  };
  const moderate = async opinion => {
    if (saving.current) return;
    saving.current = true; setPending(true); setError('');
    try { await api.patch(`${ROOT}/${selected.id}/opinions/${opinion.id}`, { hidden: !opinion.hiddenAt }); await loadOpinions(); }
    catch (cause) { setError(message(cause)); }
    finally { saving.current = false; setPending(false); }
  };
  const changeVisibility = async topic => {
    if (saving.current || busy) return;
    const published = !topic.published;
    saving.current = true; setPending(true); setVisibilityId(topic.id); setError(''); setNotice('');
    try {
      const saved = await setDiscussionVisibility(api, topic.id, published);
      setItems(current => current.map(item => item.id === saved.id ? saved : item));
      setNotice(`‘${saved.title}’ 토픽을 ${published ? '공개' : '비공개'}로 변경했습니다.`);
    } catch (cause) { setError(message(cause)); }
    finally { saving.current = false; setPending(false); setVisibilityId(null); }
  };
  return <div className="qboard-page topic-page">
    <header className="qboard-page-header"><div><h1>토론 토픽</h1><p>토픽·선택지·마스코트 말풍선과 투표 의견을 관리합니다.</p></div><button className="qboard-button primary" disabled={busy} onClick={() => { setForm(discussionForm()); setSelected(null); setError(''); }}>토픽 작성</button></header>
    {notice && <p role="status" className="topic-notice">{notice}</p>}
    {error && <p role="alert" className="qboard-error">{error}</p>}
    {!form && !selected && <>
      <form className="topic-toolbar" onSubmit={event => { event.preventDefault(); if (busy || saving.current) return; setPage(1); setKeyword(search.trim()); }}><input aria-label="토픽 제목 검색" disabled={busy} value={search} onChange={event => setSearch(event.target.value)} placeholder="토픽 제목 검색" /><button className="qboard-button" disabled={busy}>검색</button></form>
      {loading ? <p role="status">토픽을 불러오는 중...</p> : <div className="qboard-grid">{items.map(topic => <article className="qboard-card" key={topic.id}>
        <div className="qboard-card-body"><span className="qboard-category">{topic.published ? new Date(topic.endsAt) <= new Date() ? '종료' : new Date(topic.startsAt) > new Date() ? '예약' : '공개' : '비공개'}</span><h2>{topic.title}</h2><p>{topic.subtitle}</p><p>{new Date(topic.startsAt).toLocaleString('ko-KR')} ~ {new Date(topic.endsAt).toLocaleString('ko-KR')}</p><strong>{topic.voteCount}표</strong></div>
        <div className="qboard-card-actions"><button disabled={busy} className={`qboard-button topic-visibility-button${topic.published ? '' : ' primary'}`} aria-label={`${topic.title} ${topic.published ? '비공개로 전환' : '공개하기'}`} onClick={() => changeVisibility(topic)}>{visibilityId === topic.id ? '변경 중...' : topic.published ? '비공개로 전환' : '공개하기'}</button><button disabled={busy} className="qboard-button" onClick={() => open(topic.id, 'edit')}>수정</button><button disabled={busy} className="qboard-button" onClick={() => open(topic.id, 'opinions')}>결과·의견 관리</button></div>
      </article>)}</div>}
      {!loading && !items.length && <p className="qboard-state">등록된 토픽이 없습니다.</p>}
      <nav className="qboard-pagination"><button className="qboard-button" disabled={busy || page <= 1 || loading} onClick={() => setPage(value => value - 1)}>이전</button><span>{page} / {Math.max(1, Math.ceil(total / 20))}</span><button className="qboard-button" disabled={busy || page * 20 >= total || loading} onClick={() => setPage(value => value + 1)}>다음</button></nav>
    </>}
    {form && <form className="topic-editor" onSubmit={save}>
      <div className="topic-section-heading"><h2>{form.id ? '토픽 수정' : '새 토픽'}</h2><button type="button" className="qboard-button" disabled={busy} onClick={() => setForm(null)}>닫기</button></div>
      <fieldset disabled={busy}>
        <label>제목<input required maxLength={120} value={form.title} onChange={event => change('title', event.target.value)} /></label>
        <label>소제목<input maxLength={200} value={form.subtitle} onChange={event => change('subtitle', event.target.value)} /></label>
        <label>본문<textarea maxLength={3000} rows={5} value={form.body} onChange={event => change('body', event.target.value)} /></label>
        <div className="topic-columns"><label>시작일<input required type="datetime-local" value={form.startsAt} onChange={event => change('startsAt', event.target.value)} /></label><label>마감일<input required type="datetime-local" value={form.endsAt} onChange={event => change('endsAt', event.target.value)} /></label></div>
        <label className="topic-check"><input type="checkbox" checked={form.published} onChange={event => change('published', event.target.checked)} />앱에 공개하기 (시작일 이후 노출)</label>
        <ImageField label="카드 대표 이미지 · 투명 배경 지원" value={form.cardImageUrl} onChange={url => change('cardImageUrl', url)} transparent onBusy={onBusy} onError={setError} />
        <h3>본문 사진 ({form.photoUrls.length}/10)</h3>
        {form.photoUrls.map((url, index) => <div key={index} className="topic-photo-row"><ImageField label={`본문 사진 ${index + 1}`} value={url} onChange={value => change('photoUrls', form.photoUrls.map((photo, i) => i === index ? value : photo))} onBusy={onBusy} onError={setError} /><button type="button" className="qboard-button danger" onClick={() => change('photoUrls', form.photoUrls.filter((_, i) => i !== index))}>사진 삭제</button></div>)}
        <button type="button" className="qboard-button" disabled={form.photoUrls.length >= 10} onClick={() => change('photoUrls', [...form.photoUrls, ''])}>본문 사진 추가</button>
        <h3>마스코트 말풍선</h3><div className="topic-columns"><label>투표 전<textarea required maxLength={200} rows={3} value={form.mascotMessage} onChange={event => change('mascotMessage', event.target.value)} /></label><label>투표 후·마감 후<textarea required maxLength={200} rows={3} value={form.votedMascotMessage} onChange={event => change('votedMascotMessage', event.target.value)} /></label></div>
        <div className="topic-section-heading"><h3>투표 선택지 ({form.options.length}/10)</h3><button type="button" className="qboard-button" disabled={form.options.length >= 10} onClick={() => change('options', [...form.options, newDiscussionOption()])}>선택지 추가</button></div>
        {form.voteCount > 0 && <p className="topic-help">투표 중에도 최대 10개까지 선택지를 추가할 수 있습니다. 기존 선택지 삭제·이름 변경은 불가하며 설명·사진은 수정할 수 있습니다.</p>}
        {form.options.map((option, index) => <section className="topic-option" key={option._key}><div className="topic-section-heading"><h4>선택지 {index + 1}</h4><button type="button" className="qboard-button danger" disabled={form.options.length <= 2 || (form.voteCount > 0 && Boolean(option.id))} onClick={() => change('options', form.options.filter(item => item._key !== option._key))}>선택지 삭제</button></div>
          <label>이름<input required maxLength={30} disabled={form.voteCount > 0 && Boolean(option.id)} value={option.title} onChange={event => changeOption(option._key, 'title', event.target.value)} /></label>
          <label>한 줄 설명<input maxLength={100} value={option.description} onChange={event => changeOption(option._key, 'description', event.target.value)} /></label>
          <ImageField label="선택지 사진 · 투명 배경 지원" transparent clearable disabled={busy} value={option.imageUrl} onChange={url => changeOption(option._key, 'imageUrl', url)} onBusy={onBusy} onError={setError} />
        </section>)}
      </fieldset><button className="qboard-button primary" disabled={busy}>{uploads ? '사진 업로드 중...' : pending ? '저장 중...' : '저장하기'}</button>
    </form>}
    {selected && <section className="topic-editor"><div className="topic-section-heading"><div><h2>{selected.title}</h2><p>총 {selected.voteCount}표 · 의견 숨김은 득표수에 영향을 주지 않습니다.</p></div><button className="qboard-button" disabled={busy} onClick={() => setSelected(null)}>닫기</button></div>
      <div className="topic-results">{selected.options.map(option => <div key={option.id}><div className="topic-section-heading"><strong>{option.title}</strong><span>{option.voteCount}표 · {option.percentage}%</span></div><progress max="100" value={option.percentage} /></div>)}</div>
      <form className="topic-toolbar" onSubmit={event => { event.preventDefault(); setOpinionPage(1); setOpinionKeyword(opinionSearch.trim()); }}><select aria-label="선택지별 의견" value={optionId} onChange={event => { setOptionId(event.target.value); setOpinionPage(1); }}><option value="">전체 선택지</option>{selected.options.map(option => <option key={option.id} value={option.id}>{option.title}</option>)}</select><input aria-label="의견·작성자 검색" placeholder="의견·작성자 검색" value={opinionSearch} onChange={event => setOpinionSearch(event.target.value)} /><button className="qboard-button" disabled={busy}>검색</button></form>
      <p className="topic-help">익명 의견의 실제 작성자는 관리자에게만 표시됩니다.</p>
      {opinionLoading ? <p role="status">의견을 불러오는 중...</p> : <div className="topic-opinions">{opinions.map(opinion => <article key={opinion.id} className={opinion.hiddenAt ? 'is-hidden' : ''}><div><span className="qboard-category">{opinion.option.title}</span><strong>{opinion.user.nickname || '돈가스 러버'} <small>#{opinion.user.id} · {opinion.anonymous ? '익명 표시' : '닉네임 표시'}</small></strong><p>{opinion.opinion}</p><small>{new Date(opinion.createdAt).toLocaleString('ko-KR')}{opinion.hiddenAt ? ' · 숨김' : ''}</small></div><button disabled={busy} className="qboard-button" onClick={() => moderate(opinion)}>{opinion.hiddenAt ? '숨김 해제' : '의견 숨김'}</button></article>)}</div>}
      {!opinionLoading && !opinions.length && <p>조건에 맞는 의견이 없습니다.</p>}
      <nav className="qboard-pagination"><button className="qboard-button" disabled={opinionPage <= 1 || opinionLoading} onClick={() => setOpinionPage(value => value - 1)}>이전</button><span>{opinionPage} / {Math.max(1, Math.ceil(opinionTotal / 20))}</span><button className="qboard-button" disabled={opinionPage * 20 >= opinionTotal || opinionLoading} onClick={() => setOpinionPage(value => value + 1)}>다음</button></nav>
    </section>}
  </div>;
}
