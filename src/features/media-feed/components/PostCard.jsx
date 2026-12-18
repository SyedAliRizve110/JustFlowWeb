import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Heart, Link2, MessageSquare, MoreVertical, Pencil, Pin, PinOff, Trash2 } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { CommentSection } from '@/features/media-feed/components/CommentSection';
import { MediaLightbox } from '@/features/media-feed/components/MediaLightbox';
import { ResilientMedia } from '@/features/media-feed/components/ResilientMedia';
import { useAuth } from '@/shared/auth/AuthContext';
import { canModerateOrOwnItem } from '@/shared/auth/ownership';
import { formatUtcIsoDateTime } from '@/shared/lib/dateUtils';
import { Button, Card, CardContent, ConfirmDialog, EmployeeAvatar } from '@/shared/ui';

const POST_TYPE_META = {
  Announcement: {
    emoji: '📢',
    label: 'Announcement',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  Celebration: {
    emoji: '🎉',
    label: 'Celebration',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
};

function normalizePostType(rawType) {
  if (rawType === 2 || rawType === '2' || rawType === 'Announcement') return 'Announcement';
  if (rawType === 3 || rawType === '3' || rawType === 'Celebration') return 'Celebration';
  return 'General';
}

export function PostCard({
  post,
  onToggleLike,
  isLiking,
  onUpdatePost,
  isUpdating,
  onTogglePin,
  isTogglingPin,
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const isOwnPost =
    Boolean(post.userId && user?.userId) &&
    String(post.userId).toLowerCase() === String(user.userId).toLowerCase();
  const authorName = post.postedByName || (isOwnPost ? user?.fullName : '') || 'Unknown';
  const authorEmployeeId = post.employeeId || (isOwnPost ? user?.employeeId : null);

  const canLike = hasPermission(PERMISSIONS.POST_LIKE);
  const canModerate = hasPermission(PERMISSIONS.POST_MODERATE);
  const canEdit = isOwnPost && hasPermission(PERMISSIONS.POST_CREATE);
  const canDelete =
    hasPermission(PERMISSIONS.POST_DELETE) &&
    canModerateOrOwnItem({
      authorUserId: post.userId,
      currentUserId: user?.userId,
      hasPermission,
    });

  const postTypeKey = normalizePostType(post.postType);
  const postTypeBadge = POST_TYPE_META[postTypeKey] || null;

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

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/?post=${post.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
    setMenuOpen(false);
  };

  return (
    <Card className={post.isPinned ? 'border-aqua-300/80 ring-1 ring-aqua-500/15' : ''}>
      <CardContent className="p-4 sm:p-5">
        {(post.isPinned || postTypeBadge) && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {post.isPinned && (
              <span className="inline-flex items-center gap-1 rounded-full border border-aqua-200 bg-aqua-50 px-2.5 py-0.5 text-[11px] font-semibold text-aqua-800">
                <span aria-hidden="true">📌</span>
                Pinned
              </span>
            )}
            {postTypeBadge && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${postTypeBadge.badgeClass}`}
              >
                <span aria-hidden="true">{postTypeBadge.emoji}</span>
                {postTypeBadge.label}
              </span>
            )}
          </div>
        )}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {authorEmployeeId ? (
              <Link to={`/employees/${authorEmployeeId}`} className="shrink-0">
                <EmployeeAvatar employeeId={authorEmployeeId} name={authorName} size="md" fallback="TM" />
              </Link>
            ) : (
              <EmployeeAvatar employeeId={null} name={authorName} size="md" fallback="TM" />
            )}
            <div className="min-w-0">
              {authorEmployeeId ? (
                <Link
                  to={`/employees/${authorEmployeeId}`}
                  className="block truncate text-sm font-semibold text-slate-900 hover:text-aqua-700 hover:underline"
                >
                  {authorName}
                </Link>
              ) : (
                <p className="truncate text-sm font-semibold text-slate-900">{authorName}</p>
              )}
              <p className="tabular-nums text-[11px] text-slate-400">
                {formatUtcIsoDateTime(post.createdAt)}
              </p>
            </div>
          </div>

          <div className="relative">
            <button
              type="button"
              aria-label="Post options"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 z-30 mt-1 w-48 rounded-xl border border-hairline bg-surface p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5 text-slate-500" />
                    )}
                    {copied ? 'Link copied!' : 'Copy link to post'}
                  </button>

                  {canModerate && onTogglePin && (
                    <button
                      type="button"
                      disabled={isTogglingPin}
                      onClick={async () => {
                        setMenuOpen(false);
                        await onTogglePin(post.id);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                    >
                      {post.isPinned ? (
                        <PinOff className="h-3.5 w-3.5 text-aqua-700" />
                      ) : (
                        <Pin className="h-3.5 w-3.5 text-aqua-700" />
                      )}
                      {post.isPinned ? 'Unpin post' : 'Pin to top'}
                    </button>
                  )}

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setEditText(post.text || '');
                        setEditing(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Pencil className="h-3.5 w-3.5 text-slate-500" />
                      Edit post
                    </button>
                  )}

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setConfirmDeleteOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete post
                    </button>
                  )}
                </div>
              </>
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
