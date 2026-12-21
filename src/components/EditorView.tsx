import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Monitor,
  Save,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { copyTextSafely } from '../utils/motion';
import { formatEffectsSummary } from '../utils/effects';
import { SPECIMEN_COMPONENTS } from '../data/components';
import {
  CodeFormat,
  CustomizerState,
  FreeDrawItem,
  SpecimenComponentDef,
  StageBackdrop,
  ThemeDefinition,
  ViewportFrame,
} from '../types/specimen';
import { sanitizeFreeDrawItems } from '../utils/freeDraw';
import { CodeEditorPanel } from './CodeEditorPanel';
import { CustomizerPanel } from './CustomizerPanel';
import { InvertIcon } from './InvertIcon';

interface EditorViewProps {
  component: SpecimenComponentDef;
  theme: ThemeDefinition;
  format: CodeFormat;
  customizer: CustomizerState;
  code: string;
  previewDoc: string;
  isManuallyEdited: boolean;
  isSavedOnPage?: boolean;
  isInverted?: boolean;
  onToggleInvert?: () => void;
  onBack: () => void;
  onSaveAndReturn: () => void;
  onSelectComponent: (id: string) => void;
  onFormatChange: (fmt: CodeFormat) => void;
  onCustomizerChange: (patch: Partial<CustomizerState>) => void;
  onCodeChange: (nextCode: string) => void;
  onResetCode: () => void;
  onResetCustomizer: () => void;
  onRandomize: () => void;
}

export function EditorView({
  component,
  format,
  customizer,
  code,
  previewDoc,
  isManuallyEdited,
  isSavedOnPage = false,
  isInverted = false,
  onToggleInvert,
  onBack,
  onSaveAndReturn,
  onSelectComponent,
  onFormatChange,
  onCustomizerChange,
  onCodeChange,
  onResetCode,
  onResetCustomizer,
  onRandomize,
}: EditorViewProps) {
  const [showCodeEditor, setShowCodeEditor] = useState(isManuallyEdited);
  const [backdrop, setBackdrop] = useState<StageBackdrop>('grid');
  const [viewport, setViewport] = useState<ViewportFrame>('desktop');
  const [copied, setCopied] = useState(false);
  const previewIframeRef = useRef<HTMLIFrameElement>(null);
  const onCustomizerChangeRef = useRef(onCustomizerChange);
  onCustomizerChangeRef.current = onCustomizerChange;
  const currentItemsRef = useRef<FreeDrawItem[]>(customizer.freeDrawItems ?? []);
  currentItemsRef.current = customizer.freeDrawItems ?? [];
  const freeDrawHistoryRef = useRef<{
    past: FreeDrawItem[][];
    future: FreeDrawItem[][];
  }>({ past: [], future: [] });
  const [, setFreeDrawHistoryVersion] = useState(0);

  const commitFreeDrawItems = (rawItems: FreeDrawItem[], recordHistory: boolean) => {
    const next = sanitizeFreeDrawItems(rawItems);
    const prev = currentItemsRef.current;
    if (recordHistory) {
      if (JSON.stringify(prev) === JSON.stringify(next)) return;
      freeDrawHistoryRef.current.past.push(prev);
      if (freeDrawHistoryRef.current.past.length > 50) {
        freeDrawHistoryRef.current.past.shift();
      }
      freeDrawHistoryRef.current.future = [];
      setFreeDrawHistoryVersion((v) => v + 1);
    }
    currentItemsRef.current = next;
    onCustomizerChangeRef.current({ freeDrawItems: next });
  };
  const commitFreeDrawItemsRef = useRef(commitFreeDrawItems);
  commitFreeDrawItemsRef.current = commitFreeDrawItems;

  useEffect(() => {
    freeDrawHistoryRef.current = { past: [], future: [] };
    setFreeDrawHistoryVersion((v) => v + 1);
  }, [component.id]);

  useEffect(() => {
    const handlePreviewMessage = (event: MessageEvent) => {
      const iframe = previewIframeRef.current;
      if (!iframe || event.source !== iframe.contentWindow) return;
      const data = event.data as
        | {
            source?: string;
            type?: string;
            svgX?: unknown;
            svgY?: unknown;
            items?: unknown;
          }
        | null;
      if (!data || data.source !== 'graft-preview') return;
      if (data.type === 'graft-svg-position') {
        if (typeof data.svgX !== 'number' || typeof data.svgY !== 'number') return;
        if (!Number.isFinite(data.svgX) || !Number.isFinite(data.svgY)) return;
        onCustomizerChangeRef.current({
          svgPosition: 'free',
          svgX: Math.max(0, Math.min(100, Math.round(data.svgX * 100) / 100)),
          svgY: Math.max(0, Math.min(100, Math.round(data.svgY * 100) / 100)),
        });
        return;
      }
      if (data.type === 'graft-freedraw-update' && Array.isArray(data.items)) {
        commitFreeDrawItemsRef.current(data.items as FreeDrawItem[], true);
      }
    };
    window.addEventListener('message', handlePreviewMessage);
    return () => window.removeEventListener('message', handlePreviewMessage);
  }, []);

  const handlePanelChange = (patch: Partial<CustomizerState>) => {
    if (patch.freeDrawItems) {
      commitFreeDrawItems(patch.freeDrawItems, true);
      const { freeDrawItems: _ignored, ...rest } = patch;
      if (Object.keys(rest).length > 0) {
        onCustomizerChangeRef.current(rest);
      }
      return;
    }
    onCustomizerChangeRef.current(patch);
  };

  const handleResetCustomizer = () => {
    freeDrawHistoryRef.current = { past: [], future: [] };
    setFreeDrawHistoryVersion((v) => v + 1);
    onResetCustomizer();
  };

  const handleUndoFreeDraw = () => {
    const history = freeDrawHistoryRef.current;
    const previous = history.past.pop();
    if (!previous) return;
    history.future.push(currentItemsRef.current);
    currentItemsRef.current = previous;
    setFreeDrawHistoryVersion((v) => v + 1);
    onCustomizerChangeRef.current({ freeDrawItems: previous });
  };

  const handleRedoFreeDraw = () => {
    const history = freeDrawHistoryRef.current;
    const next = history.future.pop();
    if (!next) return;
    history.past.push(currentItemsRef.current);
    currentItemsRef.current = next;
    setFreeDrawHistoryVersion((v) => v + 1);
    onCustomizerChangeRef.current({ freeDrawItems: next });
  };

  const handleCopy = async () => {
    await copyTextSafely(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const fxSummary = formatEffectsSummary(customizer.effects);

  const previewFrameWidth =
    viewport === 'mobile' ? '375px' : viewport === 'tablet' ? '640px' : '100%';

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Dedicated Editor Header */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 90%, transparent)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to page"
              className="tactile-press inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:border-[var(--accent)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-primary)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Back</span>
            </button>

            <label htmlFor="editor-component-select" className="sr-only">
              Select component to edit
            </label>
            <select
              id="editor-component-select"
              value={component.id}
              onChange={(e) => onSelectComponent(e.target.value)}
              className="border px-3 py-1.5 text-sm font-semibold cursor-pointer max-w-[180px] sm:max-w-[240px]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--ink-primary)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              {SPECIMEN_COMPONENTS.map((comp) => (
                <option key={comp.id} value={comp.id}>
                  {comp.name}
                </option>
              ))}
            </select>

            <span className="hidden text-xs xl:inline whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>
              {isSavedOnPage ? 'Customized live · ' : ''}FX: {fxSummary}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleInvert && (
              <button
                type="button"
                onClick={onToggleInvert}
                aria-pressed={isInverted}
                aria-label={isInverted ? 'Disable inverted theme colors' : 'Invert theme colors'}
                title={isInverted ? 'Turn off color inversion' : 'Invert theme colors'}
                className="tactile-press inline-flex h-9 w-9 items-center justify-center border cursor-pointer transition-colors shrink-0"
                style={{
                  backgroundColor: isInverted ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  borderColor: isInverted ? 'var(--accent)' : 'var(--border-hairline)',
                  color: isInverted ? 'var(--accent)' : 'var(--ink-primary)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                <InvertIcon size={14} active={isInverted} />
              </button>
            )}

            {/* Optional live code editor toggle */}
            <button
              type="button"
              onClick={() => setShowCodeEditor((prev) => !prev)}
              aria-pressed={showCodeEditor}
              className="tactile-press inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                backgroundColor: showCodeEditor ? 'var(--accent-soft)' : 'var(--bg-surface)',
                borderColor: showCodeEditor ? 'var(--accent)' : 'var(--border-hairline)',
                color: showCodeEditor ? 'var(--accent)' : 'var(--ink-primary)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              <Code2 size={14} />
              <span className="hidden md:inline">
                {showCodeEditor ? 'Hide Code' : 'Live Code'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy Code"
              className="tactile-press inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:border-[var(--accent)]"
              style={{
                backgroundColor: copied ? 'var(--ink-primary)' : 'var(--bg-surface)',
                borderColor: copied ? 'var(--ink-primary)' : 'var(--border-strong)',
                color: copied ? 'var(--bg-canvas)' : 'var(--ink-primary)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              type="button"
              onClick={onSaveAndReturn}
              className="tactile-press inline-flex h-9 items-center gap-1.5 px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-92 shadow-sm"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-ink)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              <Save size={13} />
              <span className="hidden sm:inline">Save &amp; Return</span>
              <span className="sm:hidden">Save</span>
            </button>
          </div>
        </div>
      </header>

      {/* Editor Body */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 px-5 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start">
          {/* Left column: Preview Stage + Optional Live Code Editor */}
          <div className="flex flex-col gap-5 min-w-0">
            {/* Stage Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div
                  className="inline-flex items-center gap-0.5 border p-0.5"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-subtle)',
                    borderRadius: 'var(--radius-control)',
                  }}
                  role="group"
                  aria-label="Preview viewport width"
                >
                  {(
                    [
                      { id: 'desktop', icon: Monitor, label: 'Desktop preview' },
                      { id: 'tablet', icon: Tablet, label: 'Tablet preview' },
                      { id: 'mobile', icon: Smartphone, label: 'Mobile preview' },
                    ] as const
                  ).map(({ id, icon: Icon, label }) => {
                    const active = viewport === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setViewport(id)}
                        aria-label={label}
                        aria-pressed={active}
                        className="inline-flex h-7 w-8 items-center justify-center cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                          color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                          borderRadius: '5px',
                        }}
                      >
                        <Icon size={14} />
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                  Format: <strong style={{ color: 'var(--ink-primary)' }}>{format}</strong>
                </span>
              </div>

              <div
                className="flex items-center gap-0.5 border p-0.5"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-subtle)',
                  borderRadius: 'var(--radius-control)',
                }}
                role="group"
                aria-label="Preview stage backdrop"
              >
                {(['grid', 'surface', 'light', 'dark', 'checker'] as StageBackdrop[]).map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setBackdrop(bg)}
                    aria-pressed={backdrop === bg}
                    className="px-2.5 py-1 text-[11px] font-medium capitalize whitespace-nowrap cursor-pointer"
                    style={{
                      backgroundColor: backdrop === bg ? 'var(--bg-surface)' : 'transparent',
                      color: backdrop === bg ? 'var(--ink-primary)' : 'var(--ink-muted)',
                      borderRadius: '5px',
                    }}
                  >
                    {bg}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Sandboxed Preview */}
            <div
              className="relative flex w-full items-center justify-center border p-4 sm:p-6 overflow-hidden"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
                borderRadius: 'var(--radius-panel)',
                minHeight: showCodeEditor ? '380px' : '540px',
              }}
            >
              <div
                className="w-full overflow-hidden border transition-[max-width] duration-200"
                style={{
                  maxWidth: previewFrameWidth,
                  borderColor: viewport === 'desktop' ? 'transparent' : 'var(--border-strong)',
                  borderRadius: viewport === 'desktop' ? '8px' : '12px',
                  height: showCodeEditor ? '360px' : '480px',
                }}
              >
                <iframe
                  ref={previewIframeRef}
                  data-testid="editor-preview-iframe"
                  title={`${component.name} live preview`}
                  sandbox="allow-scripts"
                  srcDoc={previewDoc}
                  className="h-full w-full border-0"
                />
              </div>
            </div>

            {/* Optional Live Code Editor */}
            {showCodeEditor && (
              <CodeEditorPanel
                componentId={component.id}
                format={format}
                code={code}
                isManuallyEdited={isManuallyEdited}
                onFormatChange={onFormatChange}
                onCodeChange={onCodeChange}
                onResetCode={onResetCode}
              />
            )}

            {/* Quiet format picker strip when code editor is hidden */}
            {!showCodeEditor && (
              <div
                className="flex flex-wrap items-center justify-between gap-3 border px-4 py-3"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  borderRadius: 'var(--radius-panel)',
                }}
              >
                <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Export format">
                  {(
                    [
                      { id: 'tailwind', label: 'Tailwind' },
                      { id: 'vanilla', label: 'Vanilla CSS' },
                      { id: 'html', label: 'HTML' },
                      { id: 'react', label: 'React' },
                      { id: 'vue', label: 'Vue' },
                      { id: 'svelte', label: 'Svelte' },
                    ] as Array<{ id: CodeFormat; label: string }>
                  ).map((opt) => {
                    const active = opt.id === format;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onFormatChange(opt.id)}
                        className="px-3 py-1.5 text-xs font-medium cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--bg-subtle)' : 'transparent',
                          color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                          borderRadius: '6px',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setShowCodeEditor(true)}
                  className="text-xs font-semibold cursor-pointer hover:underline underline-offset-4"
                  style={{ color: 'var(--accent)' }}
                >
                  Open live code editor →
                </button>
              </div>
            )}
          </div>

          {/* Right column: Full Customizer Panel */}
          <div className="lg:sticky lg:top-20">
            <CustomizerPanel
              state={customizer}
              onChange={handlePanelChange}
              onReset={handleResetCustomizer}
              onRandomize={onRandomize}
              canUndoFreeDraw={freeDrawHistoryRef.current.past.length > 0}
              canRedoFreeDraw={freeDrawHistoryRef.current.future.length > 0}
              onUndoFreeDraw={handleUndoFreeDraw}
              onRedoFreeDraw={handleRedoFreeDraw}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
