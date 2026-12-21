import { Check } from 'lucide-react';
import { useEffect } from 'react';

export interface ToastNotice {
  id: number;
  message: string;
}

interface CopyToastProps {
  notice: ToastNotice | null;
  onDismiss: () => void;
}

/**
 * Quiet, spring-damped bottom confirmation stamp echoing tactile clipboard tools.
 */
export function CopyToast({ notice, onDismiss }: CopyToastProps) {
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(onDismiss, 2200);
    return () => window.clearTimeout(timer);
  }, [notice, onDismiss]);

  if (!notice) return null;

  return (
    <div
      key={notice.id}
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
    >
      <button
        type="button"
        onClick={onDismiss}
        className="craft-toast pointer-events-auto relative inline-flex items-center gap-2.5 overflow-hidden border px-4 py-2.5 text-xs font-medium shadow-lg cursor-pointer"
        style={{
          backgroundColor: 'var(--ink-primary)',
          borderColor: 'color-mix(in srgb, var(--bg-canvas) 16%, transparent)',
          color: 'var(--bg-canvas)',
          borderRadius: '999px',
        }}
      >
        <span
          className="inline-flex h-4 w-4 items-center justify-center rounded-full"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-ink)',
          }}
        >
          <Check size={10} strokeWidth={3} />
        </span>
        <span className="whitespace-nowrap">{notice.message}</span>
        <span
          aria-hidden="true"
          className="craft-toast-progress absolute bottom-0 left-0 h-[2px] w-full origin-left"
          style={{ backgroundColor: 'var(--accent)' }}
        />
      </button>
    </div>
  );
}
