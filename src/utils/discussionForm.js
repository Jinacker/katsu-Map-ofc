export const DISCUSSION_ROOT = '/api/v1/admin/community/discussions';
export const localDateInput = value => {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
};
export const newDiscussionOption = () => ({ _key: globalThis.crypto.randomUUID(), title: '', description: '', imageUrl: '' });
export function discussionForm(topic) {
  return topic ? { ...topic, startsAt: localDateInput(topic.startsAt), endsAt: localDateInput(topic.endsAt), cardImageUrl: topic.cardImageUrl || '', options: topic.options.map(option => ({ ...option, imageUrl: option.imageUrl || '', _key: String(option.id) })) } : {
    title: '', subtitle: '', body: '', cardImageUrl: '', photoUrls: [],
    mascotMessage: '마음이 가는 쪽을\n하나 골라보세요!', votedMascotMessage: '한 표를 보탰어요!\n우리 팀의 의견도 둘러보세요.',
    startsAt: localDateInput(new Date()), endsAt: localDateInput(new Date(Date.now() + 7 * 86400000)), published: false, options: [newDiscussionOption(), newDiscussionOption()],
  };
}
export function serializeDiscussion(form) {
  if (form.options.length < 2 || form.options.length > 10) throw new Error('선택지는 2~10개로 설정해주세요.');
  if (!form.title.trim() || !form.mascotMessage.trim() || !form.votedMascotMessage.trim()) throw new Error('제목과 투표 전·후 말풍선을 입력해주세요.');
  const titles = form.options.map(option => option.title.trim());
  if (titles.some(title => !title) || new Set(titles).size !== titles.length) throw new Error('중복되지 않는 선택지 이름을 입력해주세요.');
  const start = new Date(form.startsAt), end = new Date(form.endsAt);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start >= end) throw new Error('종료일은 시작일 이후여야 합니다.');
  return { title: form.title.trim(), subtitle: form.subtitle, body: form.body, cardImageUrl: form.cardImageUrl || null, photoUrls: form.photoUrls,
    mascotMessage: form.mascotMessage, votedMascotMessage: form.votedMascotMessage, startsAt: start.toISOString(), endsAt: end.toISOString(), published: form.published,
    ...(form.id ? { version: form.version } : {}), options: form.options.map(option => ({ ...(option.id ? { id: option.id } : {}), title: option.title.trim(), description: option.description, imageUrl: option.imageUrl || null })) };
}
