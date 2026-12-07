import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

export function FormDrawer({
  open,
  onOpenChange,
  title,
  description = '',
  children,
  footer = null,
  maxWidthClass = 'sm:max-w-[480px]',
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-[1px]" />
        <Dialog.Content
          className={`fixed inset-y-0 right-0 z-50 flex h-[100dvh] w-full flex-col border-l border-hairline bg-surface shadow-xl focus:outline-none ${maxWidthClass}`}
        >
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-hairline px-5 py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-base font-semibold text-slate-900">
                {title}
              </Dialog.Title>
              {description && (
                <Dialog.Description className="mt-0.5 text-xs text-slate-500">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close drawer"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

          {footer && (
            <div className="shrink-0 border-t border-hairline bg-surface px-5 py-3.5">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
