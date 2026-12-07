import { useState } from 'react';
import { Smile } from 'lucide-react';

const EMOJI_LIST = [
  '🎉', '👏', '🔥', '❤️', '😊', '🙌',
  '🚀', '🥳', '💡', '✅', '☕', '🏖️',
  '✨', '👍', '🤝', '🎯', '📅', '💪',
  '🌟', '📢', '🎂', '🏆', '🙏', '😄',
];

export function EmojiPickerButton({ onSelect, disabled = false }) {
  const [open, setOpen] = useState(false);

  const handlePick = (emoji) => {
    onSelect(emoji);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-label="Add emoji"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-hairline bg-surface px-2.5 text-slate-600 hover:bg-slate-50 hover:text-aqua-600 disabled:opacity-50"
      >
        <Smile className="h-4 w-4" aria-hidden="true" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute bottom-full left-0 z-40 mb-2 w-60 rounded-xl border border-hairline bg-surface p-2 shadow-lg">
            <div className="grid grid-cols-6 gap-1">
              {EMOJI_LIST.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handlePick(emoji)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-lg hover:bg-aqua-50"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
