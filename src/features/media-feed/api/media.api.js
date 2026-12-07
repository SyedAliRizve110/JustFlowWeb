import { mediaHttp } from '@/shared/api/mediaHttp';

export async function getFeedApi({ pageNumber = 1, pageSize = 10 } = {}) {
  const { data } = await mediaHttp.get('/api/post/feed', {
    params: { pageNumber, pageSize },
  });
  return data;
}

export async function createPostApi({ text = '', mediaFiles = [] }) {
  const formData = new FormData();
  if (text && text.trim()) {
    formData.append('text', text.trim());
  }
  for (const file of mediaFiles) {
    formData.append('mediaFiles', file);
  }

  const { data } = await mediaHttp.post('/api/post', formData);
  return data;
}

export async function toggleLikeApi(postId) {
  const { data } = await mediaHttp.post(`/api/post/${postId}/like`);
  return data;
}

export async function getCommentsApi(postId) {
  const { data } = await mediaHttp.get(`/api/post/${postId}/comments`);
  return data || [];
}

export async function addCommentApi({ postId, text }) {
  const { data } = await mediaHttp.post(`/api/post/${postId}/comment`, { text });
  return data;
}

export async function deletePostApi(postId) {
  await mediaHttp.delete(`/api/post/${postId}`);
  return null;
}
