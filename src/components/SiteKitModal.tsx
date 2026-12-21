import { Check, Copy, Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ThemeDefinition } from '../types/specimen';
import { SiteKitTab, getSiteKitCode } from '../utils/siteKit';
import { GraftMark } from './GraftLogo';

interface SiteKitModalProps {
  open: boolean;
  theme: ThemeDefinition;
  onClose: () => void;
}

const TABS: Array<{ id: SiteKitTab; label: string }> = [
  { id: 'theme-css', label: 'CSS Tokens' },
  { id: 'tailwind-theme', label: 'Tailwind @theme' },
  { id: 'page-shell', label: 'HTML Shell' },
  { id: 'typography', label: 'Typography' },
  { id: 'logo-svg', label: 'Logo SVG' },
];

export function SiteKitModal({ open, theme, onClose }: SiteKitModalProps) {
  const [activeTab, setActiveTab] = useState<SiteKitTab>('theme-css');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const current = getSiteKitCode(activeTab, theme);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([current.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = current.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="craft-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(10, 12, 16, 0.56)', backdropFilter: 'blur(5px)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-kit-title"
    >
      <div
        className="craft-modal flex max-h-[86vh] w-full max-w-[880px] flex-col overflow-hidden border shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          borderRadius: 'var(--radius-panel)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-start justify-between gap-4 border-b px-6 py-5"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div>
            <h2
              id="site-kit-title"
              className="font-display text-2xl font-semibold tracking-tight"
              style={{ color: 'var(--ink-primary)' }}
            >
              Copy This Website’s Kit
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Export active theme <strong style={{ color: 'var(--ink-primary)' }}>{theme.name}{theme.inverted ? ' (Inverted)' : ''}</strong>, Tailwind v4 tokens, typography, brand logo SVG, or the editorial HTML layout.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close copy site dialog"
            className="inline-flex h-9 w-9 items-center justify-center border cursor-pointer shrink-0"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--ink-secondary)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div
          className="flex items-center justify-between gap-3 border-b px-6 py-3 flex-wrap"
          style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}
        >
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {TABS.map((t) => {
              const active = t.id === activeTab;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(t.id);
                    setCopied(false);
                  }}
                  className="px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                    color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    border: active ? '1px solid var(--border-hairline)' : '1px solid transparent',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-primary)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              <Download size={13} />
              <span>Download</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-ink)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>{copied ? 'Copied' : 'Copy Code'}</span>
            </button>
          </div>
        </div>

        {activeTab === 'logo-svg' && (
          <div
            className="grid grid-cols-2 gap-3 border-b px-6 py-4 sm:grid-cols-4"
            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-canvas)' }}
          >
            <div
              className="flex flex-col items-center justify-center gap-2 border py-4"
              style={{
                backgroundColor: '#f2ede4',
                borderColor: 'rgba(24,22,28,0.12)',
                borderRadius: 'var(--radius-control)',
                color: '#18161c',
              }}
            >
              <GraftMark size={40} variant="monochrome" />
              <span className="text-[11px] font-medium" style={{ color: '#5c5852' }}>
                Ink · Paper
              </span>
            </div>
            <div
              className="flex flex-col items-center justify-center gap-2 border py-4"
              style={{
                backgroundColor: '#14151a',
                borderColor: 'rgba(255,255,255,0.1)',
                borderRadius: 'var(--radius-control)',
                color: '#faf7f2',
              }}
            >
              <GraftMark size={40} variant="inverted" />
              <span className="text-[11px] font-medium" style={{ color: '#a8a49c' }}>
                Inverted · Dark
              </span>
            </div>
            <div
              className="flex flex-col items-center justify-center gap-2 border py-4"
              style={{
                backgroundColor: '#faf7f2',
                borderColor: 'rgba(24,22,28,0.12)',
                borderRadius: 'var(--radius-control)',
                color: '#b5382a',
              }}
            >
              <GraftMark size={40} variant="monochrome" />
              <span className="text-[11px] font-medium" style={{ color: '#5c5852' }}>
                Seal Accent
              </span>
            </div>
            <div
              className="flex flex-col items-center justify-center gap-2 border py-4"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                borderRadius: 'var(--radius-control)',
                color: 'var(--ink-primary)',
              }}
            >
              <div className="flex items-center gap-2.5">
                <GraftMark size={16} variant="ink" />
                <GraftMark size={24} variant="ink" />
                <GraftMark size={36} variant="ink" />
              </div>
              <span className="text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                16 · 24 · 36 px
              </span>
            </div>
          </div>
        )}

        <pre
          className="clean-scroll m-0 flex-1 overflow-auto p-6 font-code text-xs leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--ink-primary)',
          }}
        >
          <code>{current.code}</code>
        </pre>
      </div>
    </div>
  );
}
