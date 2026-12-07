import { useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import { MediaType } from '@/shared/lib/enums';

function getFullViewUrl(url) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }
  return url.replace('/image/upload/', '/image/upload/f_auto,q_auto/');
}

export function MediaLightbox({ items = [], activeIndex, onChangeIndex, onClose }) {
  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < items.length;
  const current = isOpen ? items[activeIndex] : null;
  const hasMultiple = items.length > 1;

  useEffect(() => {
    if (!isOpen || !hasMultiple) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      } else if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % items.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, hasMultiple, isOpen, items.length, onChangeIndex]);

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 focus:outline-none"
        >
          <Dialog.Title className="sr-only">Media full-screen preview</Dialog.Title>

          <div className="fixed right-4 top-4 z-10 flex items-center gap-2">
            {current?.url && (
              <a
                href={current.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-medium text-white backdrop-blur hover:bg-white/25"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open original
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close full view"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {hasMultiple && (
            <>
              <button
                type="button"
                aria-label="Previous media"
                onClick={() => onChangeIndex((activeIndex - 1 + items.length) % items.length)}
                className="fixed left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25 sm:left-5"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next media"
                onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
                className="fixed right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25 sm:right-5"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          {current &&
            (current.mediaType === MediaType.Video ? (
              <video
                src={current.url}
                controls
                autoPlay
                className="max-h-[88vh] max-w-[92vw] rounded-lg shadow-2xl"
              />
            ) : (
              <img
                src={getFullViewUrl(current.url)}
                alt="Full view attachment"
                className="max-h-[88vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
              />
            ))}

          {hasMultiple && (
            <p className="mt-3 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
              {activeIndex + 1} / {items.length}
            </p>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
