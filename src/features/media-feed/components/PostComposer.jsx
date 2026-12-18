import { useRef, useState } from 'react';
import { ImagePlus, Send, X } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { EmojiPickerButton } from '@/features/media-feed/components/EmojiPickerButton';
import { useAuth } from '@/shared/auth/AuthContext';
import {
  formatFileSize,
  MAX_POST_FILES,
  POST_MEDIA_ACCEPT,
  validatePostMedia,
} from '@/shared/lib/fileValidators';
import { Button, Card, CardContent } from '@/shared/ui';

const POST_TYPE_OPTIONS = [
  { value: 'General', label: 'General', emoji: '' },
  { value: 'Announcement', label: 'Announcement', emoji: '📢' },
  { value: 'Celebration', label: 'Celebration', emoji: '🎉' },
];

export function PostComposer({ onCreatePost, isPending }) {
  const { user, hasPermission } = useAuth();
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const [text, setText] = useState('');
  const [postType, setPostType] = useState('General');
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');

  if (!hasPermission(PERMISSIONS.POST_CREATE)) return null;

  const handleFilePick = (event) => {
    setError('');
    const picked = Array.from(event.target.files || []);
    event.target.value = '';
    if (picked.length === 0) return;

    const combined = [...files, ...picked];
    const check = validatePostMedia(combined);
    if (!check.valid) {
      setError(check.reason);
      return;
    }
    setFiles(check.files);
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
    setError('');
  };

  const handleInsertEmoji = (emoji) => {
    const el = textareaRef.current;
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!text.trim() && files.length === 0) {
      setError('Please write a message or attach at least one photo/video.');
      return;
    }

    if (files.length > 0) {
      const check = validatePostMedia(files);
      if (!check.valid) return setError(check.reason);
    }

    try {
      await onCreatePost({ text, mediaFiles: files, postType });
      setText('');
      setPostType('General');
      setFiles([]);
    } catch (err) {
      setError(err?.message || 'Unable to publish post.');
    }
  };

  return (
    <Card>
      <CardContent className="p-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            >
              {error}
            </div>
          )}

          <textarea
            ref={textareaRef}
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Share an update with the team, ${user?.fullName?.split(' ')[0] || 'there'}...`}
            className="w-full resize-none rounded-lg border border-hairline bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-aqua-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-aqua-500/20"
          />

          {files.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {files.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="flex items-center gap-2 rounded-lg border border-hairline bg-aqua-50/60 px-2.5 py-1.5 text-xs text-slate-700"
                >
                  <span className="max-w-[160px] truncate font-medium">{file.name}</span>
                  <span className="tabular-nums text-[11px] text-slate-500">
                    {formatFileSize(file.size)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => removeFile(idx)}
                    className="rounded p-0.5 text-slate-400 hover:text-rose-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            {POST_TYPE_OPTIONS.map((option) => {
              const selected = postType === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={isPending}
                  onClick={() => setPostType(option.value)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    selected
                      ? 'border-aqua-600 bg-aqua-50 text-aqua-800'
                      : 'border-hairline bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {option.emoji && <span aria-hidden="true">{option.emoji}</span>}
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept={POST_MEDIA_ACCEPT}
                multiple
                onChange={handleFilePick}
                className="hidden"
              />
              <Button
                variant="secondary"
                size="sm"
                disabled={files.length >= MAX_POST_FILES || isPending}
                onClick={() => fileInputRef.current?.click()}
              >
                <ImagePlus className="h-4 w-4 text-aqua-600" />
                Photo / Video
              </Button>
              <EmojiPickerButton onSelect={handleInsertEmoji} disabled={isPending} />
            </div>

            <Button type="submit" size="sm" isLoading={isPending}>
              <Send className="h-3.5 w-3.5" />
              Post
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
