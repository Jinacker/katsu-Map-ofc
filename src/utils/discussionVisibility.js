import { DISCUSSION_ROOT, serializeDiscussion } from './discussionForm.js';

// 목록에 표시된 상태로 덮어쓰지 않고 최신 상세·버전으로 공개 설정만 변경한다.
export async function setDiscussionVisibility(api, id, published) {
  const response = await api.get(`${DISCUSSION_ROOT}/${id}`);
  const topic = response.data?.data ?? response.data;
  if (topic.published === published) return topic;
  // 편집 폼의 datetime-local 변환을 거치지 않아 기존 시각의 초·밀리초를 보존한다.
  const payload = serializeDiscussion({ ...topic, published });
  const saved = await api.put(`${DISCUSSION_ROOT}/${id}`, payload);
  return saved.data?.data ?? saved.data;
}
