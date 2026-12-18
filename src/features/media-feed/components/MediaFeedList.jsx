import { Newspaper } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { PostCard } from '@/features/media-feed/components/PostCard';
import { PostComposer } from '@/features/media-feed/components/PostComposer';
import { useMediaFeed } from '@/features/media-feed/hooks/useMediaFeed';
import { usePostActions } from '@/features/media-feed/hooks/usePostActions';
import { useAuth } from '@/shared/auth/AuthContext';
import { Button, EmptyState, SkeletonCard } from '@/shared/ui';

const FEED_PAGE_SIZE = 10;

export function MediaFeedList() {
  const { hasPermission } = useAuth();
  const canView = hasPermission(PERMISSIONS.POST_VIEW);

  const {
    data,
    isLoading,
    isError,
    error,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useMediaFeed(FEED_PAGE_SIZE);

  const {
    createPost,
    isCreatingPost,
    updatePost,
    isUpdatingPost,
    togglePinPost,
    isTogglingPin,
    toggleLike,
    isPostLiking,
    addComment,
    isAddingComment,
    deleteComment,
    isDeletingComment,
    deletePost,
    isDeletingPost,
  } = usePostActions(FEED_PAGE_SIZE);

  const posts = data?.pages?.flatMap((page) => page.posts || []) || [];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PostComposer onCreatePost={createPost} isPending={isCreatingPost} />

      {!canView ? null : isLoading ? (
        <div className="space-y-4">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={3} />
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
          {error?.message || 'Unable to load the company feed.'}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title="No posts yet"
          description="Be the first to share an announcement, photo, or update with your team."
        />
      ) : (
        <>
          <div className="space-y-4">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onToggleLike={toggleLike}
                isLiking={isPostLiking(post.id)}
                onUpdatePost={updatePost}
                isUpdating={isUpdatingPost}
                onTogglePin={togglePinPost}
                isTogglingPin={isTogglingPin}
                onAddComment={addComment}
                isAddingComment={isAddingComment}
                onDeleteComment={deleteComment}
                isDeletingComment={isDeletingComment}
                onDeletePost={deletePost}
                isDeleting={isDeletingPost}
              />
            ))}
          </div>

          {hasNextPage && (
            <div className="flex justify-center pt-1">
              <Button
                variant="secondary"
                isLoading={isFetchingNextPage}
                onClick={() => fetchNextPage()}
              >
                Load More Posts
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
