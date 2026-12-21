import { Check, ChevronDown, Search, X } from 'lucide-react';
import {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  PointerEvent,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { SPECIMEN_COMPONENTS } from '../data/components';
import { SVG_PRESET_MAP } from '../data/svgs';
import { CustomizerState, SpecimenComponentDef } from '../types/specimen';
import {
  clampSvgPercent,
  getBoxShadow,
  getFontStack,
  getPaddingPx,
  getSurfaceBackground,
  hexToRgba,
} from '../utils/codeGenerator';
import { getActiveEffects, getLiveEffectProps } from '../utils/effects';
import { getFreeDrawInnerMarkup } from '../utils/freeDraw';
import { sanitizeSvg } from '../utils/svgSanitizer';

interface LiveShowcaseComponentProps {
  component: SpecimenComponentDef;
  state: CustomizerState;
  onEdit: (id: string) => void;
  onSvgPositionChange?: (patch: Partial<CustomizerState>) => void;
}

function FreeDrawLayer({ state }: { state: CustomizerState }) {
  const items = state.freeDrawItems ?? [];
  if (items.length === 0) return null;
  return (
    <span
      className="sp-freedraw"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: getFreeDrawInnerMarkup(items) }}
    />
  );
}

function InlineSvgSlot({
  state,
  dragEnabled = false,
  dragCursor = 'grab',
}: {
  state: CustomizerState;
  dragEnabled?: boolean;
  dragCursor?: 'grab' | 'grabbing';
}) {
  if (state.svgPosition === 'hidden' || state.svgPreset === 'none') return null;

  const dragAttrs = dragEnabled
    ? {
        'data-graft-svg': 'true',
        style: { touchAction: 'none' as const, cursor: dragCursor },
      }
    : {};

  if (state.svgPreset === 'custom') {
    const clean = sanitizeSvg(state.customSvg || '');
    if (!clean) return null;
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center"
        {...dragAttrs}
        style={{
          width: state.svgSize,
          height: state.svgSize,
          color: state.svgColor,
          ...(dragAttrs.style || {}),
        }}
        dangerouslySetInnerHTML={{
          __html: clean.replace(
            '<svg ',
            `<svg width="${state.svgSize}" height="${state.svgSize}" `
          ),
        }}
      />
    );
  }

  const preset = SVG_PRESET_MAP[state.svgPreset];
  if (!preset || !preset.body) return null;

  return (
    <svg
      viewBox="0 0 24 24"
      width={state.svgSize}
      height={state.svgSize}
      fill="none"
      stroke={state.svgColor}
      strokeWidth={state.svgStrokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
      {...dragAttrs}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: preset.body }}
    />
  );
}

/**
 * Renders every one of the 18 components live, interactive, and seamlessly
 * responsive to ALL saved CustomizerState edits — including colors, gradients,
 * typography, SVG icons, copy, and MULTIPLE stacked CSS/JS effects.
 */
export function LiveShowcaseComponent({
  component,
  state,
  onEdit,
  onSvgPositionChange,
}: LiveShowcaseComponentProps) {
  const [searchVal, setSearchVal] = useState('');
  const [searchIndex, setSearchIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [toastDismissed, setToastDismissed] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [comparePos, setComparePos] = useState(52);
  const [gaugeVal, setGaugeVal] = useState<number>(() => {
    const n = parseInt(state.metricValue, 10);
    return Number.isFinite(n) ? Math.max(5, Math.min(100, n)) : 82;
  });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [btnClicks, setBtnClicks] = useState(0);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [isSvgDragging, setIsSvgDragging] = useState(false);
  const svgDragRef = useRef<{
    pointerId: number;
    root: HTMLElement;
    rect: DOMRect;
    halfW: number;
    halfH: number;
    offsetX: number;
    offsetY: number;
    startX: number;
    startY: number;
    moved: boolean;
    prevMinWidth: string;
    prevMinHeight: string;
  } | null>(null);
  const suppressSvgClickRef = useRef(false);

  const computeSvgDragPos = (
    clientX: number,
    clientY: number,
    info: NonNullable<typeof svgDragRef.current>
  ) => {
    const rect = info.rect;
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    const cx = clientX - info.offsetX;
    const cy = clientY - info.offsetY;
    const minX = Math.min(info.halfW + 2, width / 2);
    const maxX = Math.max(width - info.halfW - 2, width / 2);
    const minY = Math.min(info.halfH + 2, height / 2);
    const maxY = Math.max(height - info.halfH - 2, height / 2);
    const px = Math.min(Math.max(cx - rect.left, minX), maxX);
    const py = Math.min(Math.max(cy - rect.top, minY), maxY);
    return {
      x: clampSvgPercent(Math.round((px / width) * 10000) / 100, 82),
      y: clampSvgPercent(Math.round((py / height) * 10000) / 100, 16),
    };
  };

  const handleSvgPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (!onSvgPositionChange) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target as Element | null;
    const icon = target?.closest?.('[data-graft-svg]') as HTMLElement | null;
    const root = e.currentTarget as HTMLElement;
    if (!icon || !root.contains(icon)) return;
    const rect = root.getBoundingClientRect();
    const iconRect = icon.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    if (tilt.rx !== 0 || tilt.ry !== 0) setTilt({ rx: 0, ry: 0 });
    svgDragRef.current = {
      pointerId: e.pointerId,
      root,
      rect,
      halfW: Math.max(8, iconRect.width / 2),
      halfH: Math.max(8, iconRect.height / 2),
      offsetX: e.clientX - (iconRect.left + iconRect.width / 2),
      offsetY: e.clientY - (iconRect.top + iconRect.height / 2),
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      prevMinWidth: root.style.minWidth,
      prevMinHeight: root.style.minHeight,
    };
    try {
      root.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture may be unavailable; window-level drag still works.
    }
  };

  const handleSvgPointerMove = (e: PointerEvent<HTMLElement>) => {
    const info = svgDragRef.current;
    if (!info || e.pointerId !== info.pointerId) return;
    if (!info.moved) {
      const dx = e.clientX - info.startX;
      const dy = e.clientY - info.startY;
      if (Math.hypot(dx, dy) < 4) return;
      info.moved = true;
      info.root.style.minWidth = `${info.rect.width}px`;
      info.root.style.minHeight = `${info.rect.height}px`;
      setIsSvgDragging(true);
    }
    e.preventDefault();
    setDragPos(computeSvgDragPos(e.clientX, e.clientY, info));
  };

  const handleSvgPointerEnd = (e: PointerEvent<HTMLElement>) => {
    const info = svgDragRef.current;
    if (!info || e.pointerId !== info.pointerId) return;
    svgDragRef.current = null;
    try {
      info.root.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release failures.
    }
    info.root.style.minWidth = info.prevMinWidth;
    info.root.style.minHeight = info.prevMinHeight;
    if (!info.moved || e.type === 'pointercancel') {
      setDragPos(null);
      setIsSvgDragging(false);
      return;
    }
    suppressSvgClickRef.current = true;
    window.setTimeout(() => {
      suppressSvgClickRef.current = false;
    }, 90);
    const pos = computeSvgDragPos(e.clientX, e.clientY, info);
    setDragPos(null);
    setIsSvgDragging(false);
    onSvgPositionChange?.({ svgPosition: 'free', svgX: pos.x, svgY: pos.y });
  };

  const handleSvgClickCapture = (e: ReactMouseEvent<HTMLElement>) => {
    if (!suppressSvgClickRef.current) return;
    e.preventDefault();
    e.stopPropagation();
  };

  const svgDragHandlers = onSvgPositionChange
    ? {
        onPointerDown: handleSvgPointerDown,
        onPointerMove: handleSvgPointerMove,
        onPointerUp: handleSvgPointerEnd,
        onPointerCancel: handleSvgPointerEnd,
        onClickCapture: handleSvgClickCapture,
      }
    : {};

  const searchQuery = searchVal.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (component.id !== 'command-search' || !searchQuery) return [];
    return SPECIMEN_COMPONENTS.filter((item) =>
      [item.name, item.kind, item.category, item.summary, item.id]
        .join(' ')
        .toLowerCase()
        .includes(searchQuery)
    );
  }, [component.id, searchQuery]);

  const jumpToSearchResult = (id: string) => {
    const target = document.querySelector<HTMLElement>(`[data-element-id="${id}"]`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.classList.remove('search-hit-flash');
      // Force a reflow so repeating the same search replays the highlight.
      void target.offsetWidth;
      target.classList.add('search-hit-flash');
      window.setTimeout(() => target.classList.remove('search-hit-flash'), 1900);
    }
    setSearchVal('');
    setSearchIndex(0);
  };

  useEffect(() => {
    if (component.id !== 'command-search') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const input = searchInputRef.current;
        if (input) {
          input.focus({ preventScroll: true });
          input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [component.id]);

  const fx = getLiveEffectProps(state);
  const activeEffects = getActiveEffects(state);
  const pad = getPaddingPx(state.paddingScale);
  const bg = getSurfaceBackground(state);
  const fontFamily = getFontStack(state.fontFamily);
  const scale = state.fontScale / 100;
  const borderWidth =
    state.stylePreset === 'brutalist' ? Math.max(2, state.borderWidth) : state.borderWidth;
  const boxShadow = getBoxShadow(
    state.shadowDepth,
    state.stylePreset,
    state.borderColor,
    state.accentColor,
    activeEffects,
    state.effectIntensity
  );

  const handleTiltMove = (e: PointerEvent<HTMLElement>) => {
    if (!fx.hasTilt || svgDragRef.current?.moved) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ rx: -y * fx.maxTiltDeg, ry: x * fx.maxTiltDeg });
  };

  const resetTilt = () => {
    if (tilt.rx !== 0 || tilt.ry !== 0) setTilt({ rx: 0, ry: 0 });
  };

  const tiltTransform =
    fx.hasTilt && (tilt.rx !== 0 || tilt.ry !== 0)
      ? `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
      : undefined;

  const surfaceStyle: CSSProperties = {
    ...fx.style,
    position: 'relative',
    overflow: 'hidden',
    fontFamily,
    color: state.textColor,
    background: bg,
    borderWidth: `${borderWidth}px`,
    borderStyle: 'solid',
    borderColor: state.borderColor,
    borderRadius: `${state.borderRadius}px`,
    boxShadow,
    letterSpacing: `${state.letterSpacing}em`,
    transform: tiltTransform,
  };

  const effectiveSvgPosition = dragPos ? 'free' : state.svgPosition;
  const resolvedSvgX = dragPos ? dragPos.x : clampSvgPercent(state.svgX, 82);
  const resolvedSvgY = dragPos ? dragPos.y : clampSvgPercent(state.svgY, 16);
  const svgDragEnabled = Boolean(onSvgPositionChange);

  const leadSvg =
    effectiveSvgPosition === 'leading' ? (
      <InlineSvgSlot state={state} dragEnabled={svgDragEnabled} />
    ) : null;
  const trailSvg =
    effectiveSvgPosition === 'trailing' ? (
      <InlineSvgSlot state={state} dragEnabled={svgDragEnabled} />
    ) : null;
  const cornerSvg =
    effectiveSvgPosition === 'corner' && state.svgPreset !== 'none' ? (
      <span
        className={`absolute right-4 top-4 z-10 opacity-90 ${svgDragEnabled ? '' : 'pointer-events-none'}`}
        style={{ right: Math.max(12, pad.x * 0.8), top: Math.max(12, pad.y * 0.8) }}
      >
        <InlineSvgSlot state={state} dragEnabled={svgDragEnabled} />
      </span>
    ) : null;

  const renderFreeSvg = (iconState: CustomizerState) =>
    effectiveSvgPosition === 'free' && iconState.svgPreset !== 'none' ? (
      <span
        className="pointer-events-auto absolute z-20 inline-flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
        style={{
          left: `${resolvedSvgX}%`,
          top: `${resolvedSvgY}%`,
          outline: isSvgDragging ? `1.5px dashed ${state.accentColor}` : undefined,
          outlineOffset: 4,
          borderRadius: 6,
        }}
      >
        <InlineSvgSlot
          state={iconState}
          dragEnabled={svgDragEnabled}
          dragCursor={isSvgDragging ? 'grabbing' : 'grab'}
        />
      </span>
    ) : null;
  const freeSvg = renderFreeSvg(state);

  const renderSurface = (children: ReactNode, extraClass = '', extraStyle: CSSProperties = {}) => (
    <div
      {...svgDragHandlers}
      onPointerMove={(e) => {
        if (fx.hasTilt) handleTiltMove(e);
        handleSvgPointerMove(e);
      }}
      onPointerLeave={fx.hasTilt ? resetTilt : undefined}
      className={`relative w-full ${fx.className} ${extraClass}`}
      style={{ ...surfaceStyle, ...extraStyle }}
    >
      {cornerSvg}
      {freeSvg}
      <div className="relative z-10">{children}</div>
      <FreeDrawLayer state={state} />
    </div>
  );

  switch (component.id) {
    case 'tactile-button': {
      const isSolidFilled = state.surfaceMode === 'solid' && state.stylePreset !== 'outline';
      const btnSvgState =
        isSolidFilled && state.svgColor.toLowerCase() === state.accentColor.toLowerCase()
          ? { ...state, svgColor: state.accentInk }
          : state;
      const btnLeadSvg =
        effectiveSvgPosition === 'leading' ? (
          <InlineSvgSlot state={btnSvgState} dragEnabled={svgDragEnabled} />
        ) : null;
      const btnTrailSvg =
        effectiveSvgPosition === 'trailing' ? (
          <InlineSvgSlot state={btnSvgState} dragEnabled={svgDragEnabled} />
        ) : null;
      const btnFreeSvg = renderFreeSvg(btnSvgState);
      return (
        <div className="flex flex-col items-start gap-2.5 sm:items-center sm:text-center">
          <div
            onPointerMove={fx.hasTilt ? handleTiltMove : undefined}
            onPointerLeave={fx.hasTilt ? resetTilt : undefined}
            className="inline-block"
          >
            <button
              type="button"
              {...svgDragHandlers}
              onClick={() => setBtnClicks((c) => c + 1)}
              className={`tactile-press relative inline-flex items-center justify-center gap-2.5 overflow-hidden cursor-pointer ${fx.className}`}
              style={{
                ...fx.style,
                fontFamily,
                fontWeight: state.fontWeight,
                fontSize: `${(0.95 * scale).toFixed(3)}rem`,
                letterSpacing: `${state.letterSpacing}em`,
                padding: `${Math.round(pad.y * 0.72)}px ${Math.round(pad.x * 1.15)}px`,
                borderRadius: `${state.borderRadius}px`,
                borderWidth: `${state.stylePreset === 'outline' ? Math.max(1, borderWidth) : borderWidth}px`,
                borderStyle: 'solid',
                borderColor: state.stylePreset === 'outline' ? state.borderColor : 'transparent',
                background: isSolidFilled ? state.accentColor : bg,
                color: isSolidFilled ? state.accentInk : state.textColor,
                boxShadow,
                transform: tiltTransform,
              }}
            >
              <span className="relative z-10 inline-flex items-center gap-2.5">
                {btnLeadSvg}
                <span>{btnClicks > 0 ? `Clicked (${btnClicks})` : state.ctaText}</span>
                {btnTrailSvg}
              </span>
              {btnFreeSvg}
              <FreeDrawLayer state={state} />
            </button>
          </div>
          <p className="text-xs max-w-[28ch]" style={{ color: 'var(--ink-muted)' }}>
            {state.description}
          </p>
        </div>
      );
    }

    case 'metric-stat':
      return renderSurface(
        <div>
          <p className="text-xs font-medium" style={{ color: state.mutedColor }}>
            {state.label}
          </p>
          <div
            className="mt-1 tracking-tight tabular-nums leading-none"
            style={{
              fontSize: `${(2.45 * scale).toFixed(3)}rem`,
              fontWeight: state.fontWeight,
            }}
          >
            {state.metricValue}
          </div>
          <h3 className="mt-2 text-sm font-semibold">{state.title}</h3>
          <p className="mt-1 text-xs leading-relaxed" style={{ color: state.mutedColor }}>
            {state.description}
          </p>
          <svg viewBox="0 0 240 42" className="mt-4 h-10 w-full" fill="none" aria-hidden="true">
            <path
              d="M2 34 L42 29 L82 31 L122 19 L164 21 L202 11 L238 5"
              stroke={state.accentColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M2 34 L42 29 L82 31 L122 19 L164 21 L202 11 L238 5 L238 40 L2 40 Z"
              fill={hexToRgba(state.accentColor, 0.14)}
            />
          </svg>
          <div
            className="mt-3 flex items-center justify-between border-t pt-2.5 text-[11px]"
            style={{ borderColor: state.borderColor, color: state.mutedColor }}
          >
            <span>{state.secondaryText}</span>
            <span className="font-semibold" style={{ color: state.accentColor }}>
              {state.ctaText}
            </span>
          </div>
        </div>,
        '',
        { padding: `${pad.y}px ${pad.x}px` }
      );

    case 'command-search': {
      const activeSearchIndex = searchResults.length
        ? Math.min(searchIndex, searchResults.length - 1)
        : 0;

      return (
        <div className="w-full space-y-2">
          <div className="relative">
            {renderSurface(
              <div className="flex items-center gap-2.5">
                {leadSvg || <Search size={15} style={{ color: state.mutedColor }} />}
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchVal}
                  onChange={(e) => {
                    setSearchVal(e.target.value);
                    setSearchIndex(0);
                  }}
                  onKeyDown={(e) => {
                    if (!searchQuery) return;
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      if (searchResults.length) {
                        setSearchIndex((i) => (Math.min(i, searchResults.length - 1) + 1) % searchResults.length);
                      }
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      if (searchResults.length) {
                        setSearchIndex((i) => (Math.min(i, searchResults.length - 1) - 1 + searchResults.length) % searchResults.length);
                      }
                    } else if (e.key === 'Enter') {
                      e.preventDefault();
                      const hit = searchResults[activeSearchIndex] ?? searchResults[0];
                      if (hit) jumpToSearchResult(hit.id);
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      setSearchVal('');
                      setSearchIndex(0);
                    }
                  }}
                  placeholder={state.title}
                  aria-label={state.label}
                  role="combobox"
                  aria-expanded={Boolean(searchQuery)}
                  aria-controls="graft-component-search-results"
                  aria-autocomplete="list"
                  aria-activedescendant={
                    searchQuery && searchResults[activeSearchIndex]
                      ? `graft-search-option-${searchResults[activeSearchIndex].id}`
                      : undefined
                  }
                  autoComplete="off"
                  className="flex-1 min-w-0 bg-transparent outline-none"
                  style={{
                    color: state.textColor,
                    fontSize: `${(0.92 * scale).toFixed(3)}rem`,
                    fontWeight: state.fontWeight,
                  }}
                />
                {searchVal ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchVal('');
                      setSearchIndex(0);
                      searchInputRef.current?.focus();
                    }}
                    className="text-xs font-medium cursor-pointer"
                    style={{ color: state.accentColor }}
                  >
                    Clear
                  </button>
                ) : (
                  <kbd
                    className="font-code border px-2 py-0.5 text-[11px] whitespace-nowrap"
                    style={{
                      borderColor: state.borderColor,
                      color: state.mutedColor,
                      borderRadius: '5px',
                      backgroundColor: hexToRgba(state.textColor, 0.04),
                    }}
                  >
                    {state.ctaText}
                  </kbd>
                )}
              </div>,
              '',
              { padding: `${Math.max(10, pad.y - 4)}px ${pad.x}px` }
            )}

            {searchQuery && (
              <div
                id="graft-component-search-results"
                role="listbox"
                aria-label="Component search results"
                className="mt-2 overflow-hidden border"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  borderRadius: 'var(--radius-panel)',
                  boxShadow: '0 18px 40px -16px color-mix(in srgb, var(--ink-primary) 28%, transparent), 0 2px 8px -2px color-mix(in srgb, var(--ink-primary) 10%, transparent)',
                }}
              >
                {searchResults.length > 0 ? (
                  <>
                    <div
                      className="flex items-center justify-between gap-3 border-b px-3.5 py-2 text-[10px] font-medium uppercase tracking-wider"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      <span>
                        {searchResults.length} matching component{searchResults.length === 1 ? '' : 's'}
                      </span>
                      <span className="hidden font-code normal-case tracking-normal sm:inline">
                        ↑↓ navigate · ↵ jump · esc clear
                      </span>
                    </div>
                    <ul className="clean-scroll max-h-[280px] overflow-auto p-1.5">
                      {searchResults.map((item, idx) => {
                        const active = idx === activeSearchIndex;
                        return (
                          <li key={item.id}>
                            <button
                              id={`graft-search-option-${item.id}`}
                              type="button"
                              role="option"
                              aria-selected={active}
                              onMouseEnter={() => setSearchIndex(idx)}
                              onClick={() => jumpToSearchResult(item.id)}
                              className="flex w-full cursor-pointer items-start justify-between gap-3 px-3 py-2 text-left transition-colors"
                              style={{
                                backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                                borderRadius: 'calc(var(--radius-control) - 1px)',
                                outline: active
                                  ? '1px solid color-mix(in srgb, var(--accent) 45%, transparent)'
                                  : 'none',
                              }}
                            >
                              <span className="min-w-0">
                                <span
                                  className="block text-xs font-semibold"
                                  style={{ color: 'var(--ink-primary)' }}
                                >
                                  {item.name}
                                </span>
                                <span
                                  className="mt-0.5 block text-[11px] leading-snug"
                                  style={{ color: 'var(--ink-muted)' }}
                                >
                                  {item.summary}
                                </span>
                              </span>
                              <span
                                className="shrink-0 whitespace-nowrap font-code text-[10px]"
                                style={{ color: 'var(--accent)' }}
                              >
                                {item.kind}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                ) : (
                  <div className="px-4 py-4 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    No components match{' '}
                    <strong style={{ color: 'var(--ink-primary)' }}>“{searchVal.trim()}”</strong>.
                    Try “button”, “tabs”, “card”, or “input”.
                  </div>
                )}
              </div>
            )}
          </div>
          <p
            className="px-1 text-[11px]"
            style={{ color: searchQuery && searchResults.length === 0 ? 'var(--accent)' : 'var(--ink-muted)' }}
          >
            {searchQuery
              ? searchResults.length > 0
                ? `${searchResults.length} match${searchResults.length === 1 ? '' : 'es'} — press Enter to jump to that component on the page.`
                : `No components found for “${searchVal.trim()}”.`
              : state.description}
          </p>
        </div>
      );
    }

    case 'pricing-tier':
      return renderSurface(
        <div>
          <div className="text-xs font-medium" style={{ color: state.mutedColor }}>
            {state.label}
          </div>
          <h3
            className="mt-1 tracking-tight leading-snug"
            style={{ fontSize: `${(1.32 * scale).toFixed(3)}rem`, fontWeight: state.fontWeight }}
          >
            {state.title}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed" style={{ color: state.mutedColor }}>
            {state.description}
          </p>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-4xl font-bold tabular-nums tracking-tight">
              {billing === 'monthly' ? state.metricValue : '$0'}
            </span>
            <span className="text-xs" style={{ color: state.mutedColor }}>
              {billing === 'monthly' ? state.secondaryText : 'still free forever'}
            </span>
          </div>
          <div
            className="mt-3.5 inline-flex gap-1 border p-0.5"
            style={{ borderColor: state.borderColor, borderRadius: '7px' }}
          >
            {(['monthly', 'annual'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setBilling(mode)}
                className="px-2.5 py-1 text-[11px] font-medium capitalize cursor-pointer"
                style={{
                  backgroundColor: billing === mode ? state.accentColor : 'transparent',
                  color: billing === mode ? state.accentInk : state.mutedColor,
                  borderRadius: '5px',
                }}
              >
                {mode}
              </button>
            ))}
          </div>
          <ul
            className="mt-4 space-y-2 border-t pt-3.5 text-xs"
            style={{ borderColor: state.borderColor }}
          >
            <li className="flex items-center gap-2">
              <Check size={13} style={{ color: state.accentColor }} />
              <span>6 framework exports ready to paste</span>
            </li>
            <li className="flex items-center gap-2">
              <Check size={13} style={{ color: state.accentColor }} />
              <span>Stackable effects + custom inline SVG</span>
            </li>
            <li className="flex items-center gap-2">
              <Check size={13} style={{ color: state.accentColor }} />
              <span>Optional live code editor &amp; save to page</span>
            </li>
          </ul>
          <button
            type="button"
            onClick={() => onEdit(component.id)}
            className="tactile-press mt-4 w-full py-2.5 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: state.accentColor,
              color: state.accentInk,
              borderRadius: `${Math.max(4, state.borderRadius - 4)}px`,
            }}
          >
            {state.ctaText}
          </button>
        </div>,
        '',
        { padding: `${pad.y}px ${pad.x}px` }
      );

    case 'accordion-faq': {
      const items = [
        { q: state.title, a: state.description },
        { q: state.ctaText, a: state.secondaryText },
        {
          q: 'What happens when I click Save & Return?',
          a: 'Your edited colors, text, stacked effects—or manual live code—persist right on this page and update the Copy button immediately.',
        },
      ];
      return renderSurface(
        <div>
          <p className="mb-2 text-[11px] font-medium" style={{ color: state.mutedColor }}>
            {state.label}
          </p>
          <div className="divide-y" style={{ borderColor: state.borderColor }}>
            {items.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={`${idx}-${item.q}`} className="py-3" style={{ borderColor: state.borderColor }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? -1 : idx)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
                    style={{
                      fontSize: `${(0.92 * scale).toFixed(3)}rem`,
                      fontWeight: state.fontWeight,
                      color: state.textColor,
                    }}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      {leadSvg}
                      <span>{item.q}</span>
                    </span>
                    <ChevronDown
                      size={15}
                      className="shrink-0 transition-transform duration-200"
                      style={{
                        color: state.mutedColor,
                        transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
                      }}
                    />
                  </button>
                  <div className="accordion-panel" data-open={open ? 'true' : 'false'}>
                    <div>
                      <p
                        className="pt-2 text-xs leading-relaxed"
                        style={{ color: state.mutedColor }}
                      >
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>,
        '',
        { padding: `${pad.y}px ${pad.x}px` }
      );
    }

    case 'toast-notice':
      return toastDismissed ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 border border-dashed px-4 py-3 text-xs"
          style={{ borderColor: 'var(--border-strong)', borderRadius: 'var(--radius-control)' }}
        >
          <span style={{ color: 'var(--ink-muted)' }}>Notice dismissed.</span>
          <button
            type="button"
            onClick={() => setToastDismissed(false)}
            className="font-semibold cursor-pointer hover:underline"
            style={{ color: state.accentColor }}
          >
            {state.ctaText}
          </button>
        </div>
      ) : (
        renderSurface(
          <div className="flex items-start gap-3">
            {leadSvg && <div className="mt-0.5 shrink-0">{leadSvg}</div>}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 text-[11px]">
                <strong style={{ color: state.accentColor }}>{state.label}</strong>
                <span style={{ color: state.mutedColor }}>· {state.secondaryText}</span>
              </div>
              <div
                className="mt-0.5"
                style={{ fontSize: `${(0.92 * scale).toFixed(3)}rem`, fontWeight: state.fontWeight }}
              >
                {state.title}
              </div>
              <p className="mt-0.5 text-xs leading-relaxed" style={{ color: state.mutedColor }}>
                {state.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setToastDismissed(true)}
              aria-label="Dismiss demo toast"
              className="shrink-0 cursor-pointer p-1 opacity-70 hover:opacity-100"
              style={{ color: state.mutedColor }}
            >
              <X size={14} />
            </button>
          </div>,
          '',
          { padding: `${Math.max(12, pad.y - 2)}px ${pad.x}px` }
        )
      );

    case 'segmented-tabs': {
      const tabs = [
        { label: state.label, copy: state.description },
        {
          label: state.title,
          copy: 'Layer Hover Lift, Glass Blur, Shimmer, Film Grain, Glow, Tilt, Pulse, and Crisp Tone together without CSS conflicts.',
        },
        {
          label: state.ctaText,
          copy: 'Pick Tailwind, Vanilla CSS, HTML, React, Vue, or Svelte once—every Copy toolbar exports your customized code.',
        },
        {
          label: state.secondaryText,
          copy: 'Return from the editor with Save & Return to watch your exact element update live right inside this page.',
        },
      ];
      return renderSurface(
        <div>
          <div
            className="grid grid-cols-4 gap-1 p-1"
            style={{
              backgroundColor: hexToRgba(state.textColor, 0.05),
              borderRadius: `${Math.max(4, state.borderRadius - 2)}px`,
            }}
            role="tablist"
          >
            {tabs.map((tab, idx) => (
              <button
                key={`${idx}-${tab.label}`}
                type="button"
                role="tab"
                aria-selected={activeTab === idx}
                onClick={() => setActiveTab(idx)}
                className="py-1.5 text-xs cursor-pointer whitespace-nowrap transition-colors"
                style={{
                  fontWeight: state.fontWeight,
                  backgroundColor: activeTab === idx ? state.accentColor : 'transparent',
                  color: activeTab === idx ? state.accentInk : state.mutedColor,
                  borderRadius: `${Math.max(3, state.borderRadius - 4)}px`,
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <p className="mt-3.5 text-xs leading-relaxed sm:text-sm" style={{ color: state.mutedColor }}>
            {tabs[activeTab]?.copy}
          </p>
        </div>,
        '',
        { padding: `${pad.y}px ${pad.x}px` }
      );
    }

    case 'editorial-quote':
      return (
        <figure
          {...svgDragHandlers}
          onPointerMove={(e) => {
            if (fx.hasTilt) handleTiltMove(e);
            handleSvgPointerMove(e);
          }}
          onPointerLeave={fx.hasTilt ? resetTilt : undefined}
          className={`relative mx-auto max-w-[740px] border-y text-center ${fx.className}`}
          style={{
            ...fx.style,
            fontFamily,
            color: state.textColor,
            background: state.surfaceMode === 'solid' && state.bgColor === 'var(--bg-surface)' ? 'transparent' : bg,
            borderColor: state.borderColor,
            borderTopWidth: `${Math.max(1, borderWidth)}px`,
            borderBottomWidth: `${Math.max(1, borderWidth)}px`,
            padding: `${Math.round(pad.y * 1.4)}px ${pad.x}px`,
            boxShadow: activeEffects.includes('glow') ? boxShadow : undefined,
            letterSpacing: `${state.letterSpacing}em`,
            transform: tiltTransform,
          }}
        >
          <p className="text-[11px] font-medium tracking-wider uppercase" style={{ color: state.mutedColor }}>
            {state.label} · {state.secondaryText}
          </p>
          <blockquote
            className="mx-auto mt-3 max-w-[34ch] italic leading-snug"
            style={{
              fontSize: `clamp(1.35rem, 2.8vw, ${(1.95 * scale).toFixed(3)}rem)`,
              fontWeight: state.fontWeight,
              textWrap: 'balance',
            }}
          >
            “{state.title}”
          </blockquote>
          <figcaption className="mt-4 text-xs font-sans" style={{ color: state.mutedColor }}>
            {state.description}
          </figcaption>
          {freeSvg}
          <FreeDrawLayer state={state} />
        </figure>
      );

    case 'breadcrumb-trail':
      return (
        <nav aria-label="Living page breadcrumb" className="inline-flex max-w-full">
          <ol
            {...svgDragHandlers}
            onPointerMove={(e) => {
              if (fx.hasTilt) handleTiltMove(e);
              handleSvgPointerMove(e);
            }}
            onPointerLeave={fx.hasTilt ? resetTilt : undefined}
            className={`relative inline-flex flex-wrap items-center gap-2 overflow-hidden text-xs ${fx.className}`}
            style={{
              ...surfaceStyle,
              padding: `${Math.max(8, pad.y * 0.58)}px ${Math.max(12, pad.x * 0.78)}px`,
            }}
          >
            <li className="inline-flex items-center gap-1.5" style={{ color: state.mutedColor }}>
              {leadSvg}
              <span>{state.label}</span>
            </li>
            <li aria-hidden="true" style={{ color: state.borderColor }}>/</li>
            <li style={{ color: state.mutedColor }}>{state.title}</li>
            <li aria-hidden="true" style={{ color: state.borderColor }}>/</li>
            <li aria-current="page" style={{ color: state.textColor, fontWeight: state.fontWeight }}>
              {state.description}
            </li>
            {freeSvg}
            <FreeDrawLayer state={state} />
          </ol>
        </nav>
      );

    case 'empty-state':
      return renderSurface(
        <div className="flex flex-col items-center py-2 text-center">
          <div
            className="mb-3 grid h-12 w-12 place-items-center rounded-full border"
            style={{
              borderColor: state.borderColor,
              backgroundColor: hexToRgba(state.accentColor, 0.09),
            }}
          >
            {leadSvg || (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={state.accentColor} strokeWidth="1.75">
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <path d="M9 12h6M12 9v6" />
              </svg>
            )}
          </div>
          <p className="text-[11px] font-medium" style={{ color: state.mutedColor }}>
            {state.label}
          </p>
          <h3
            className="mt-1 tracking-tight"
            style={{ fontSize: `${(1.22 * scale).toFixed(3)}rem`, fontWeight: state.fontWeight }}
          >
            {state.title}
          </h3>
          <p className="mt-1.5 max-w-[38ch] text-xs leading-relaxed" style={{ color: state.mutedColor }}>
            {state.description}
          </p>
          <div className="mt-4 inline-flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onEdit(component.id)}
              className="tactile-press px-4 py-2 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: state.accentColor,
                color: state.accentInk,
                borderRadius: `${Math.max(4, state.borderRadius - 4)}px`,
              }}
            >
              {state.ctaText}
            </button>
            <span className="text-xs font-medium" style={{ color: state.mutedColor }}>
              {state.secondaryText}
            </span>
          </div>
        </div>,
        '',
        { padding: `${Math.round(pad.y * 1.1)}px ${pad.x}px`, borderStyle: 'dashed' }
      );

    case 'split-compare':
      return renderSurface(
        <div>
          <div
            className="relative h-44 overflow-hidden select-none border-b"
            style={{ borderColor: state.borderColor }}
          >
            <div className="absolute inset-0 flex flex-col justify-end p-5" style={{ backgroundColor: hexToRgba(state.textColor, 0.04) }}>
              <span
                className="absolute left-4 top-4 px-2 py-0.5 text-[10px] font-semibold"
                style={{
                  borderRadius: '4px',
                  backgroundColor: hexToRgba(state.textColor, 0.1),
                  color: state.textColor,
                }}
              >
                {state.label}
              </span>
              <div className="max-w-[210px] space-y-2">
                <div className="h-3 w-28 rounded" style={{ backgroundColor: hexToRgba(state.textColor, 0.18) }} />
                <div className="h-2.5 w-44 rounded" style={{ backgroundColor: hexToRgba(state.textColor, 0.1) }} />
                <div className="h-2.5 w-32 rounded" style={{ backgroundColor: hexToRgba(state.textColor, 0.1) }} />
              </div>
            </div>
            <div
              className="absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap"
              style={{ width: `${comparePos}%`, backgroundColor: hexToRgba(state.accentColor, 0.14) }}
            >
              <div className="flex h-full flex-col justify-end p-5">
                <span
                  className="absolute left-4 top-4 px-2 py-0.5 text-[10px] font-semibold"
                  style={{
                    borderRadius: '4px',
                    backgroundColor: state.accentColor,
                    color: state.accentInk,
                  }}
                >
                  {state.title}
                </span>
                <div className="font-display text-lg font-semibold" style={{ color: state.textColor }}>
                  Live Customized
                </div>
                <div className="text-xs" style={{ color: state.mutedColor }}>
                  Balanced ink, grain &amp; rhythm.
                </div>
              </div>
            </div>
            <div
              className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2"
              style={{ left: `${comparePos}%`, backgroundColor: state.accentColor }}
            >
              <span
                className="absolute left-1/2 top-1/2 grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-xs font-bold shadow"
                style={{ backgroundColor: state.accentColor, color: state.accentInk }}
              >
                ↔
              </span>
            </div>
            <input
              type="range"
              min={12}
              max={88}
              value={comparePos}
              onChange={(e) => setComparePos(Number(e.target.value))}
              aria-label="Drag comparison split position"
              className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
            />
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs" style={{ color: state.mutedColor }}>
            <span>{state.description}</span>
            <strong className="font-code tabular-nums" style={{ color: state.textColor }}>
              {comparePos}%
            </strong>
          </div>
        </div>
      );

    case 'radial-gauge': {
      const r = 42;
      const circ = 2 * Math.PI * r;
      const dashOffset = circ * (1 - gaugeVal / 100);
      return renderSurface(
        <div className="flex flex-col items-center text-center">
          <div className="relative grid h-28 w-28 place-items-center">
            <svg viewBox="0 0 100 100" className="h-28 w-28" aria-hidden="true">
              <circle cx="50" cy="50" r={r} fill="none" stroke={hexToRgba(state.textColor, 0.1)} strokeWidth="8" />
              <circle
                cx="50"
                cy="50"
                r={r}
                fill="none"
                stroke={state.accentColor}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 50 50)"
                style={{ transition: 'stroke-dashoffset 150ms ease' }}
              />
            </svg>
            <span
              className="font-code absolute text-xl tabular-nums"
              style={{ fontWeight: state.fontWeight, color: state.textColor }}
            >
              {gaugeVal}%
            </span>
          </div>
          <div className="mt-2 text-sm font-semibold">{state.title}</div>
          <p className="mt-0.5 text-[11px] max-w-[26ch]" style={{ color: state.mutedColor }}>
            {state.description}
          </p>
          <label className="mt-3 flex w-full items-center gap-3 text-[11px]" style={{ color: state.mutedColor }}>
            <span>{state.ctaText}</span>
            <input
              type="range"
              min={5}
              max={100}
              value={gaugeVal}
              onChange={(e) => setGaugeVal(Number(e.target.value))}
              aria-label="Adjust radial gauge percentage"
              className="specimen-range flex-1"
            />
          </label>
        </div>,
        '',
        { padding: `${pad.y}px ${pad.x}px` }
      );
    }

    case 'step-timeline':
      return renderSurface(
        <ol className="space-y-4">
          {[
            { n: '1', title: state.label, desc: 'Move your cursor over any piece to reveal Edit & Copy.', done: true },
            { n: '2', title: state.title, desc: 'Tune tokens, layer effects, or open the live code editor.', active: true },
            { n: '3', title: state.description, desc: `${state.secondaryText} · Zero external packages required.` },
          ].map((step, idx) => (
            <li key={step.n} className="relative flex items-start gap-3">
              {idx < 2 && (
                <span
                  aria-hidden="true"
                  className="absolute left-[13px] top-7 h-[28px] w-px"
                  style={{ backgroundColor: state.borderColor }}
                />
              )}
              <span
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-semibold tabular-nums"
                style={{
                  backgroundColor: step.done ? state.accentColor : state.bgColor,
                  borderColor: step.done || step.active ? state.accentColor : state.borderColor,
                  color: step.done ? state.accentInk : step.active ? state.accentColor : state.mutedColor,
                }}
              >
                {step.n}
              </span>
              <div>
                <div
                  style={{
                    fontSize: `${(0.92 * scale).toFixed(3)}rem`,
                    fontWeight: state.fontWeight,
                  }}
                >
                  {step.title}
                </div>
                <div className="mt-0.5 text-xs leading-relaxed" style={{ color: state.mutedColor }}>
                  {step.desc}
                </div>
              </div>
            </li>
          ))}
        </ol>,
        '',
        { padding: `${pad.y}px ${pad.x}px` }
      );

    case 'keycap-combo':
      return renderSurface(
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: state.mutedColor }}>
            {leadSvg}
            <span>{state.label}</span>
          </div>
          <div className="flex items-center gap-2 font-code text-sm font-semibold">
            {[state.title, state.description, state.ctaText].map((key, idx) => (
              <div key={`${idx}-${key}`} className="flex items-center gap-2">
                <kbd
                  className="min-w-[44px] border border-b-[3px] px-3 py-2 text-center"
                  style={{
                    backgroundColor: idx === 2 ? state.accentColor : state.bgColor,
                    color: idx === 2 ? state.accentInk : state.textColor,
                    borderColor: idx === 2 ? state.accentColor : state.borderColor,
                    borderRadius: `${Math.max(4, state.borderRadius)}px`,
                    fontWeight: state.fontWeight,
                  }}
                >
                  {key}
                </kbd>
                {idx < 2 && <span style={{ color: state.mutedColor }}>+</span>}
              </div>
            ))}
          </div>
          <span className="text-xs" style={{ color: state.mutedColor }}>
            {state.secondaryText}
          </span>
        </div>,
        '',
        { padding: `${pad.y}px ${pad.x}px` }
      );

    case 'magnetic-card':
      return renderSurface(
        <div>
          <div className="text-[11px] font-medium" style={{ color: state.accentColor }}>
            {state.label}
          </div>
          <h3
            className="mt-1.5 tracking-tight leading-snug"
            style={{ fontSize: `${(1.38 * scale).toFixed(3)}rem`, fontWeight: state.fontWeight }}
          >
            {state.title}
          </h3>
          <p className="mt-2 text-xs leading-relaxed sm:text-sm" style={{ color: state.mutedColor }}>
            {state.description}
          </p>
          <div
            className="mt-5 flex items-center justify-between gap-3 border-t pt-3.5 text-[11px]"
            style={{ borderColor: state.borderColor, color: state.mutedColor }}
          >
            <span>{activeEffects.length > 0 ? `${activeEffects.length} stacked: ${activeEffects.join(', ')}` : state.secondaryText}</span>
            <button
              type="button"
              onClick={() => onEdit(component.id)}
              className="tactile-press px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: state.accentColor,
                color: state.accentInk,
                borderRadius: `${Math.max(4, state.borderRadius - 4)}px`,
              }}
            >
              {state.ctaText}
            </button>
          </div>
        </div>,
        '',
        { padding: `${Math.round(pad.y * 1.1)}px ${pad.x}px` }
      );

    case 'ticket-stub':
      return renderSurface(
        <div className="grid grid-cols-[1fr_92px]">
          <div style={{ padding: `${pad.y}px ${pad.x}px` }}>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: state.accentColor }}>
              {leadSvg}
              <span>{state.label}</span>
            </div>
            <div
              className="mt-1.5 leading-tight tracking-tight"
              style={{ fontSize: `${(1.25 * scale).toFixed(3)}rem`, fontWeight: state.fontWeight }}
            >
              {state.title}
            </div>
            <p className="mt-1 text-xs" style={{ color: state.mutedColor }}>
              {state.description}
            </p>
            <div className="mt-4 flex gap-2 text-[11px] font-medium tabular-nums">
              <span>{state.ctaText}</span>
              <span style={{ color: state.mutedColor }}>·</span>
              <span>{state.metricValue}</span>
            </div>
          </div>
          <div
            className="flex flex-col items-center justify-center gap-2 border-l border-dashed px-2"
            style={{
              borderColor: state.borderColor,
              backgroundColor: hexToRgba(state.textColor, 0.03),
            }}
          >
            <svg viewBox="0 0 36 74" className="h-14 w-7" style={{ color: state.textColor }} aria-hidden="true">
              <rect x="0" y="0" width="36" height="3" fill="currentColor" />
              <rect x="0" y="6" width="36" height="1.5" fill="currentColor" />
              <rect x="0" y="10" width="36" height="4" fill="currentColor" />
              <rect x="0" y="18" width="36" height="2" fill="currentColor" />
              <rect x="0" y="23" width="36" height="5" fill="currentColor" />
              <rect x="0" y="31" width="36" height="2" fill="currentColor" />
              <rect x="0" y="37" width="36" height="6" fill="currentColor" />
              <rect x="0" y="47" width="36" height="2" fill="currentColor" />
              <rect x="0" y="53" width="36" height="4" fill="currentColor" />
              <rect x="0" y="61" width="36" height="2" fill="currentColor" />
              <rect x="0" y="67" width="36" height="5" fill="currentColor" />
            </svg>
            <span className="font-code text-[9px]" style={{ color: state.mutedColor }}>
              {state.secondaryText}
            </span>
          </div>
        </div>
      );

    case 'grain-banner':
      return renderSurface(
        <div>
          <div className="text-[11px] font-medium" style={{ color: state.accentColor }}>
            {state.label} · {state.secondaryText}
          </div>
          <h3
            className="mt-1.5 max-w-[24ch] leading-tight tracking-tight"
            style={{
              fontSize: `clamp(1.3rem, 2.4vw, ${(1.75 * scale).toFixed(3)}rem)`,
              fontWeight: state.fontWeight,
              textWrap: 'balance',
            }}
          >
            {state.title}
          </h3>
          <p className="mt-2 max-w-[48ch] text-xs leading-relaxed sm:text-sm" style={{ color: state.mutedColor }}>
            {state.description}
          </p>
          <button
            type="button"
            onClick={() => onEdit(component.id)}
            className="tactile-press mt-4 px-4 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: state.accentColor,
              color: state.accentInk,
              borderRadius: `${Math.max(4, state.borderRadius - 4)}px`,
            }}
          >
            {state.ctaText}
          </button>
        </div>,
        '',
        { padding: `${Math.round(pad.y * 1.2)}px ${Math.round(pad.x * 1.1)}px` }
      );

    case 'bento-spotlight':
    default:
      return renderSurface(
        <div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-6 opacity-45"
            style={{
              backgroundImage: `linear-gradient(to right, ${hexToRgba(state.textColor, 0.06)} 1px, transparent 1px), linear-gradient(to bottom, ${hexToRgba(state.textColor, 0.06)} 1px, transparent 1px)`,
              backgroundSize: '28px 28px',
              maskImage: 'radial-gradient(ellipse at top right, black 15%, transparent 72%)',
              WebkitMaskImage: 'radial-gradient(ellipse at top right, black 15%, transparent 72%)',
            }}
          />
          <div className="relative z-10">
            <div className="text-[11px] font-semibold" style={{ color: state.accentColor }}>
              {state.label} · {state.secondaryText}
            </div>
            <h3
              className="mt-1.5 leading-tight tracking-tight"
              style={{
                fontSize: `clamp(1.25rem, 2.2vw, ${(1.65 * scale).toFixed(3)}rem)`,
                fontWeight: state.fontWeight,
              }}
            >
              {state.title}
            </h3>
            <p className="mt-2 max-w-[44ch] text-xs leading-relaxed sm:text-sm" style={{ color: state.mutedColor }}>
              {state.description}
            </p>
            <button
              type="button"
              onClick={() => onEdit(component.id)}
              className="tactile-press mt-4 px-4 py-2 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: state.accentColor,
                color: state.accentInk,
                borderRadius: `${Math.max(4, state.borderRadius - 4)}px`,
              }}
            >
              {state.ctaText}
            </button>
          </div>
        </div>,
        '',
        { padding: `${Math.round(pad.y * 1.2)}px ${Math.round(pad.x * 1.1)}px` }
      );
  }
}
