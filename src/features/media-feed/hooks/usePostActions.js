import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  addCommentApi,
  createPostApi,
  deletePostApi,
  toggleLikeApi,
} from '@/features/media-feed/api/media.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { queryKeys } from '@/shared/lib/queryKeys';

export function usePostActions(pageSize = 10) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [pendingLikes, setPendingLikes] = useState(() => new Set());
  const feedKey = queryKeys.media.feed(pageSize);

  const createPostMutation = useMutation({
    mutationFn: createPostApi,
    onSuccess: (createdPost) => {
      const patchedPost = {
        ...createdPost,
        postedByName: createdPost.postedByName || user?.fullName || 'Team Member',
      };
      queryClient.setQueryData(feedKey, (old) => {
        if (!old?.pages?.length) return old;
        const [firstPage, ...rest] = old.pages;
        return {
          ...old,
          pages: [
            {
              ...firstPage,
              posts: [patchedPost, ...(firstPage.posts || [])],
              totalCount: (firstPage.totalCount ?? 0) + 1,
            },
            ...rest,
          ],
        };
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.media.all });
    },
  });

  const likeMutation = useMutation({
    mutationFn: toggleLikeApi,
    onMutate: async (postId) => {
      setPendingLikes((prev) => new Set(prev).add(postId));
      await queryClient.cancelQueries({ queryKey: feedKey });
      const previousFeed = queryClient.getQueryData(feedKey);

      queryClient.setQueryData(feedKey, (old) => {
        if (!old?.pages) return old;
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            posts: (page.posts || []).map((post) => {
              if (post.id !== postId) return post;
              const nextLiked = !post.isLikedByCurrentUser;
              return {
                ...post,
                isLikedByCurrentUser: nextLiked,
                likeCount: Math.max(0, (post.likeCount || 0) + (nextLiked ? 1 : -1)),
              };
            }),
          })),
        };
      });

      return { previousFeed };
    },
    onError: (_err, _postId, context) => {
      if (context?.previousFeed) {
        queryClient.setQueryData(feedKey, context.previousFeed);
      }
    },
    onSettled: (_data, _err, postId) => {
      setPendingLikes((prev) => {
        const next = new Set(prev);
        next.delete(postId);
        return next;
      });
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: addCommentApi,
    onSuccess: (_comment, { postId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.media.comments(postId) });
      queryClient.setQueryData(feedKey, (old) => {
        if (!old?.pages) return old;
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            posts: (page.posts || []).map((post) =>
              post.id === postId
                ? { ...post, commentCount: (post.commentCount || 0) + 1 }
                : post
            ),
          })),
        };
      });
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: deletePostApi,
    onSuccess: (_res, postId) => {
      queryClient.setQueryData(feedKey, (old) => {
        if (!old?.pages) return old;
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            posts: (page.posts || []).filter((post) => post.id !== postId),
          })),
        };
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.media.all });
    },
  });

  return {
    createPost: createPostMutation.mutateAsync,
    isCreatingPost: createPostMutation.isPending,
    toggleLike: (postId) => {
      if (!pendingLikes.has(postId)) likeMutation.mutate(postId);
    },
    isPostLiking: (postId) => pendingLikes.has(postId),
    addComment: addCommentMutation.mutateAsync,
    isAddingComment: addCommentMutation.isPending,
    deletePost: deletePostMutation.mutateAsync,
    isDeletingPost: deletePostMutation.isPending,
  };
}
