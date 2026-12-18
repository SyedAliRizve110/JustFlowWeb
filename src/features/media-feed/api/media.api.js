import { mediaHttp } from '@/shared/api/mediaHttp';

export async function getFeedApi({ pageNumber = 1, pageSize = 10 } = {}) {
  const { data } = await mediaHttp.get('/api/post/feed', {
    params: { pageNumber, pageSize },
  });
  return data;
}

export async function createPostApi({ text = '', mediaFiles = [], postType = 'General' }) {
  const formData = new FormData();
  if (text && text.trim()) {
    formData.append('text', text.trim());
  }
  if (postType) {
    formData.append('postType', postType);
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

export async function updatePostApi({ postId, text }) {
  const { data } = await mediaHttp.put(`/api/post/${postId}`, { text });
  return data;
}

export async function deleteCommentApi({ postId, commentId }) {
  await mediaHttp.delete(`/api/post/${postId}/comment/${commentId}`);
  return null;
}

export async function deletePostApi(postId) {
  await mediaHttp.delete(`/api/post/${postId}`);
  return null;
}

export async function togglePinPostApi(postId) {
  const { data } = await mediaHttp.patch(`/api/post/${postId}/pin`);
  return data;
}
