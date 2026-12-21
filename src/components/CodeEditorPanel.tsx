import { Check, Copy, Download, RotateCcw } from 'lucide-react';
import { KeyboardEvent, useRef, useState } from 'react';
import { CodeFormat } from '../types/specimen';
import { getFormatExtension } from '../utils/codeGenerator';

interface CodeEditorPanelProps {
  componentId: string;
  format: CodeFormat;
  code: string;
  isManuallyEdited: boolean;
  onFormatChange: (format: CodeFormat) => void;
  onCodeChange: (nextCode: string) => void;
  onResetCode: () => void;
}

const FORMAT_TABS: Array<{ id: CodeFormat; label: string }> = [
  { id: 'tailwind', label: 'Tailwind' },
  { id: 'vanilla', label: 'Vanilla CSS' },
  { id: 'html', label: 'HTML' },
  { id: 'react', label: 'React' },
  { id: 'vue', label: 'Vue' },
  { id: 'svelte', label: 'Svelte' },
];

export function CodeEditorPanel({
  componentId,
  format,
  code,
  isManuallyEdited,
  onFormatChange,
  onCodeChange,
  onResetCode,
}: CodeEditorPanelProps) {
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const lines = code.split('\n');
  const lineCount = lines.length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const ext = getFormatExtension(format);
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${componentId}-${format}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = textareaRef.current;
      if (!el) return;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = code.slice(0, start) + '  ' + code.slice(end);
      onCodeChange(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  return (
    <section
      aria-label="Live code editor"
      className="flex flex-col border overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
        borderRadius: 'var(--radius-panel)',
      }}
    >
      {/* Format bar & actions */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5"
        style={{
          borderColor: 'var(--border-hairline)',
          backgroundColor: 'var(--bg-subtle)',
        }}
      >
        <div role="tablist" aria-label="Code output format" className="flex items-center gap-1 overflow-x-auto">
          {FORMAT_TABS.map((tab) => {
            const active = format === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onFormatChange(tab.id)}
                className="px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                  color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                  border: active ? '1px solid var(--border-hairline)' : '1px solid transparent',
                  borderRadius: '6px',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {isManuallyEdited && (
            <button
              type="button"
              onClick={onResetCode}
              className="inline-flex items-center gap-1 border px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--ink-primary)',
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '6px',
              }}
            >
              <RotateCcw size={12} />
              <span>Sync with Customizer</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownload}
            aria-label="Download component code"
            className="inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--ink-primary)',
              borderRadius: '6px',
            }}
          >
            <Download size={13} />
            <span className="hidden sm:inline">Download</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-ink)',
              borderRadius: '6px',
            }}
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? 'Copied' : 'Copy Code'}</span>
          </button>
        </div>
      </div>

      {/* Editable code canvas */}
      <div
        className="clean-scroll relative flex max-h-[340px] min-h-[240px] overflow-auto"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        <div
          aria-hidden="true"
          className="select-none border-r py-4 pl-3 pr-3 text-right font-code text-[12px] leading-[1.6] tabular-nums"
          style={{
            borderColor: 'var(--border-hairline)',
            color: 'var(--ink-muted)',
            backgroundColor: 'var(--bg-subtle)',
            minWidth: '42px',
          }}
        >
          {Array.from({ length: lineCount }, (_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          aria-label="Editable component source code"
          value={code}
          onChange={(e) => onCodeChange(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          wrap="off"
          className="min-h-[240px] w-full flex-1 resize-none border-0 bg-transparent p-4 font-code text-[12px] leading-[1.6] outline-none"
          style={{ color: 'var(--ink-primary)', tabSize: 2 }}
        />
      </div>

      {/* Quiet bottom metadata row */}
      <div
        className="flex items-center justify-between border-t px-4 py-2 text-[11px] font-code tabular-nums"
        style={{
          borderColor: 'var(--border-hairline)',
          color: 'var(--ink-muted)',
          backgroundColor: 'var(--bg-subtle)',
        }}
      >
        <span>
          {isManuallyEdited ? 'Manual edit active — live preview synced' : 'Live synced with customizer'}
        </span>
        <span>
          {lineCount} lines · {code.length} chars · .{getFormatExtension(format)}
        </span>
      </div>
    </section>
  );
}
