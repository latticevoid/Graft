import { Check, Copy, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { ReactNode, useState } from 'react';
import { SpecimenComponentDef } from '../types/specimen';
import { copyTextSafely } from '../utils/motion';

interface CopyableFrameProps {
  component: SpecimenComponentDef;
  codeToCopy: string;
  isEdited?: boolean;
  isJustSaved?: boolean;
  onEdit: (componentId: string) => void;
  onReset?: (componentId: string) => void;
  onCopied?: (componentName: string) => void;
  children: ReactNode;
  className?: string;
}

/**
 * Seamless in-page inspectable element wrapper.
 * By default it renders zero outer border, card chrome, or caption so the
 * website reads naturally. Hovering or focusing reveals a hairline dashed
 * outline and a compact floating top-right Edit / Copy toolbar.
 */
export function CopyableFrame({
  component,
  codeToCopy,
  isEdited = false,
  isJustSaved = false,
  onEdit,
  onReset,
  onCopied,
  children,
  className = '',
}: CopyableFrameProps) {
  const [copied, setCopied] = useState(false);
  const [stampKey, setStampKey] = useState(0);

  const handleCopy = async () => {
    await copyTextSafely(codeToCopy);
    setCopied(true);
    setStampKey((k) => k + 1);
    onCopied?.(component.name);
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div
      data-element-id={component.id}
      data-edited={isEdited ? 'true' : 'false'}
      data-force-toolbar={copied ? 'true' : undefined}
      className={`live-inspect ${isJustSaved ? 'live-saved-flash' : ''} ${className}`}
    >
      {/* Subtle dashed hairline outline appearing only on hover/focus/save-flash */}
      <span aria-hidden="true" className="inspect-outline" />

      {/* Quiet vermilion dot indicating this element has saved local customizations */}
      {isEdited && (
        <span
          aria-label={`${component.name} has saved edits`}
          title="Edited live on this page"
          className="pointer-events-none absolute -left-1.5 -top-1.5 z-20 h-2.5 w-2.5 rounded-full border"
          style={{
            backgroundColor: 'var(--accent)',
            borderColor: 'var(--bg-canvas)',
          }}
        />
      )}

      {/* Floating top-right toolbar revealed on hover / focus */}
      <div className="inspect-toolbar" role="toolbar" aria-label={`${component.name} actions`}>
        <span
          className="hidden sm:inline max-w-[140px] truncate px-2 text-[10px] font-medium"
          style={{ color: 'var(--ink-muted)' }}
        >
          {isEdited ? `${component.name} · Edited` : component.name}
        </span>

        {isEdited && onReset && (
          <button
            type="button"
            onClick={() => onReset(component.id)}
            aria-label={`Reset ${component.name} to default`}
            title="Reset to default"
            className="tactile-press inline-flex h-7 w-7 items-center justify-center rounded-md border cursor-pointer hover:border-[var(--accent)]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--ink-secondary)',
            }}
          >
            <RotateCcw size={11} />
          </button>
        )}

        <button
          type="button"
          onClick={() => onEdit(component.id)}
          aria-label={`Edit ${component.name}`}
          className="tactile-press group/edit inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-[11px] font-medium whitespace-nowrap cursor-pointer hover:border-[var(--accent)]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            color: 'var(--ink-primary)',
          }}
        >
          <SlidersHorizontal
            size={11}
            className="transition-transform duration-200 group-hover/edit:rotate-90"
          />
          <span>Edit</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${component.name} code`}
          className="tactile-press relative inline-flex h-7 items-center justify-center rounded-md px-2.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer"
          style={{
            backgroundColor: copied ? 'var(--ink-primary)' : 'var(--accent)',
            color: copied ? 'var(--bg-canvas)' : 'var(--accent-ink)',
          }}
        >
          {stampKey > 0 && copied && (
            <span key={stampKey} aria-hidden="true" className="copy-stamp-ring" />
          )}
          <span className="copy-morph" data-copied={copied ? 'true' : 'false'}>
            <span className="copy-morph-layer copy-morph-idle">
              <Copy size={11} />
              <span>Copy</span>
            </span>
            <span className="copy-morph-layer copy-morph-done">
              <Check size={11} strokeWidth={2.5} />
              <span>Copied</span>
            </span>
          </span>
        </button>
      </div>

      {/* Live interactive element rendered directly on the page */}
      <div className="relative z-10 w-full">{children}</div>
    </div>
  );
}
