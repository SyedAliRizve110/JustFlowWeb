import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Send, Trash2 } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { getCommentsApi } from '@/features/media-feed/api/media.api';
import { EmojiPickerButton } from '@/features/media-feed/components/EmojiPickerButton';
import { useAuth } from '@/shared/auth/AuthContext';
import { canModerateOrOwnItem } from '@/shared/auth/ownership';
import { formatUtcIsoDateTime } from '@/shared/lib/dateUtils';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, EmployeeAvatar, SkeletonLine } from '@/shared/ui';

export function CommentSection({
  postId,
  onAddComment,
  isAdding,
  onDeleteComment,
  isDeletingComment,
}) {
  const { user, hasPermission } = useAuth();
  const inputRef = useRef(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const handleInsertEmoji = (emoji) => {
    const el = inputRef.current;
    if (!el) {
      setText((prev) => prev + emoji);
      return;
    }
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const next = text.slice(0, start) + emoji + text.slice(end);
    setText(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + emoji.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const { data: comments = [], isLoading } = useQuery({
    queryKey: queryKeys.media.comments(postId),
    queryFn: () => getCommentsApi(postId),
  });

  const canComment = hasPermission(PERMISSIONS.POST_COMMENT);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!text.trim()) return;

    try {
      await onAddComment({ postId, text: text.trim() });
      setText('');
    } catch (err) {
      setError(err?.message || 'Unable to post comment.');
    }
  };

  return (
    <div className="mt-3 space-y-3 border-t border-hairline pt-3">
      {isLoading ? (
        <div className="space-y-2">
          <SkeletonLine className="h-3.5 w-3/4" />
          <SkeletonLine className="h-3.5 w-1/2" />
        </div>
      ) : comments.length === 0 ? (
        <p className="text-xs text-slate-400">No comments yet. Start the conversation!</p>
      ) : (
        <ul className="space-y-2.5">
          {comments.map((comment) => {
            const isOwnComment =
              Boolean(comment.userId && user?.userId) &&
              String(comment.userId).toLowerCase() === String(user.userId).toLowerCase();
            const canDeleteThisComment =
              Boolean(onDeleteComment) &&
              (hasPermission(PERMISSIONS.POST_COMMENT) || hasPermission(PERMISSIONS.POST_MODERATE)) &&
              canModerateOrOwnItem({
                authorUserId: comment.userId,
                currentUserId: user?.userId,
                hasPermission,
              });

            const commentAuthor = comment.commentedByName || (isOwnComment ? user?.fullName : '') || 'Unknown';
            const commentEmployeeId = comment.employeeId || (isOwnComment ? user?.employeeId : null);

            return (
              <li key={comment.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <EmployeeAvatar
                      employeeId={commentEmployeeId}
                      name={commentAuthor}
                      size="xs"
                      fallback="TM"
                    />
                    {commentEmployeeId ? (
                      <Link
                        to={`/employees/${commentEmployeeId}`}
                        className="truncate font-semibold text-slate-900 hover:text-aqua-700 hover:underline"
                      >
                        {commentAuthor}
                      </Link>
                    ) : (
                      <span className="truncate font-semibold text-slate-900">{commentAuthor}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums text-[11px] text-slate-400">
                      {formatUtcIsoDateTime(comment.createdAt)}
                    </span>
                    {canDeleteThisComment && (
                      <button
                        type="button"
                        aria-label="Delete comment"
                        disabled={isDeletingComment}
                        onClick={() => onDeleteComment({ postId, commentId: comment.id })}
                        className="rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-slate-700">{comment.text}</p>
              </li>
            );
          })}
        </ul>
      )}

      {error && <p className="text-xs text-rose-600">{error}</p>}

      {canComment && (
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a comment..."
            className="min-h-[40px] flex-1 rounded-lg border border-hairline bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-aqua-600 focus:outline-none"
          />
          <EmojiPickerButton onSelect={handleInsertEmoji} />
          <Button type="submit" size="sm" isLoading={isAdding} disabled={!text.trim()}>
            <Send className="h-3.5 w-3.5" />
          </Button>
        </form>
      )}
    </div>
  );
}
