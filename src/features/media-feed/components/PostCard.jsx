import { useState } from 'react';
import { Heart, MessageSquare, Pencil, Trash2 } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { CommentSection } from '@/features/media-feed/components/CommentSection';
import { MediaLightbox } from '@/features/media-feed/components/MediaLightbox';
import { ResilientMedia } from '@/features/media-feed/components/ResilientMedia';
import { useAuth } from '@/shared/auth/AuthContext';
import { canModerateOrOwnItem } from '@/shared/auth/ownership';
import { formatUtcIsoDateTime } from '@/shared/lib/dateUtils';
import { Button, Card, CardContent, ConfirmDialog } from '@/shared/ui';

export function PostCard({
  post,
  onToggleLike,
  isLiking,
  onUpdatePost,
  isUpdating,
  onAddComment,
  isAddingComment,
  onDeleteComment,
  isDeletingComment,
  onDeletePost,
  isDeleting,
}) {
  const { user, hasPermission } = useAuth();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(post.text || '');

  const isOwnPost =
    Boolean(post.userId && user?.userId) &&
    String(post.userId).toLowerCase() === String(user.userId).toLowerCase();
  const authorName = post.postedByName || (isOwnPost ? user?.fullName : '') || 'Unknown';
  const initials = authorName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const canLike = hasPermission(PERMISSIONS.POST_LIKE);
  const canEdit = isOwnPost && hasPermission(PERMISSIONS.POST_CREATE);
  const canDelete =
    hasPermission(PERMISSIONS.POST_DELETE) &&
    canModerateOrOwnItem({
      authorUserId: post.userId,
      currentUserId: user?.userId,
      hasPermission,
    });

  const mediaItems = post.media || [];
  const mediaCount = mediaItems.length;

  const handleConfirmDelete = async () => {
    await onDeletePost(post.id);
    setConfirmDeleteOpen(false);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!onUpdatePost) return;
    await onUpdatePost({ postId: post.id, text: editText.trim() });
    setEditing(false);
  };

  return (
    <Card>
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-aqua-50 text-xs font-semibold text-aqua-700">
              {initials || 'TM'}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{authorName}</p>
              <p className="tabular-nums text-[11px] text-slate-400">
                {formatUtcIsoDateTime(post.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {canEdit && (
              <button
                type="button"
                aria-label="Edit post"
                onClick={() => {
                  setEditText(post.text || '');
                  setEditing((prev) => !prev);
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-aqua-50 hover:text-aqua-700"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                aria-label="Delete post"
                onClick={() => setConfirmDeleteOpen(true)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {editing ? (
          <form onSubmit={handleSaveEdit} className="mt-3 space-y-2">
            <textarea
              rows={3}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full rounded-lg border border-hairline bg-white px-3 py-2 text-sm text-slate-900 focus:border-aqua-600 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" size="sm" variant="secondary" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" isLoading={isUpdating}>
                Save
              </Button>
            </div>
          </form>
        ) : (
          post.text && (
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
              {post.text}
            </p>
          )
        )}

        {mediaCount === 1 && (
          <div className="mt-3">
            <ResilientMedia
              item={mediaItems[0]}
              fit="contain"
              className="max-h-[420px] w-full"
              onClick={() => setLightboxIndex(0)}
            />
          </div>
        )}

        {mediaCount === 2 && (
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {mediaItems.map((item, idx) => (
              <ResilientMedia
                key={item.id}
                item={item}
                className="h-52 w-full sm:h-60"
                onClick={() => setLightboxIndex(idx)}
              />
            ))}
          </div>
        )}

        {mediaCount >= 3 && (
          <div className="mt-3 grid h-64 grid-cols-2 grid-rows-2 gap-1.5 sm:h-72">
            <ResilientMedia
              item={mediaItems[0]}
              className="row-span-2 h-full w-full"
              onClick={() => setLightboxIndex(0)}
            />
            <ResilientMedia
              item={mediaItems[1]}
              className="h-full w-full"
              onClick={() => setLightboxIndex(1)}
            />
            <ResilientMedia
              item={mediaItems[2]}
              className="h-full w-full"
              onClick={() => setLightboxIndex(2)}
            />
          </div>
        )}

        <div className="mt-3.5 flex items-center gap-2 border-t border-hairline/70 pt-3">
          <button
            type="button"
            disabled={!canLike || isLiking}
            onClick={() => onToggleLike(post.id)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              post.isLikedByCurrentUser
                ? 'bg-rose-50 text-rose-600'
                : 'text-slate-600 hover:bg-slate-100'
            } disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <Heart
              className={`h-4 w-4 ${post.isLikedByCurrentUser ? 'fill-rose-600' : ''}`}
              aria-hidden="true"
            />
            <span className="tabular-nums">{post.likeCount ?? 0}</span>
          </button>

          <button
            type="button"
            onClick={() => setCommentsOpen((prev) => !prev)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              commentsOpen ? 'bg-aqua-50 text-aqua-700' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            <span className="tabular-nums">{post.commentCount ?? 0}</span>
            <span className="hidden sm:inline">Comments</span>
          </button>
        </div>

        {commentsOpen && (
          <CommentSection
            postId={post.id}
            onAddComment={onAddComment}
            isAdding={isAddingComment}
            onDeleteComment={onDeleteComment}
            isDeletingComment={isDeletingComment}
          />
        )}
      </CardContent>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Delete this post?"
        description="This post and its comments will be removed from the company feed."
        confirmLabel="Delete Post"
        isPending={isDeleting}
        onConfirm={handleConfirmDelete}
      />

      <MediaLightbox
        items={mediaItems}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />
    </Card>
  );
}
