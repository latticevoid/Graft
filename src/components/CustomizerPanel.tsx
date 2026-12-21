import {
  ArrowUpRight,
  Check,
  Circle,
  Diamond,
  Eraser,
  Heart,
  Highlighter,
  Minus,
  MousePointer2,
  Pencil,
  Redo2,
  RotateCcw,
  Shuffle,
  Square,
  Star,
  Trash2,
  Triangle,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { ColorField } from './ColorField';
import { InvertIcon } from './InvertIcon';
import { PALETTE_SWATCHES, invertCssColor } from '../data/themes';
import { SVG_PRESETS } from '../data/svgs';
import {
  CustomizerState,
  FontChoice,
  FreeDrawTool,
  PaddingScale,
  ShadowDepth,
  StylePreset,
  SurfaceMode,
  SvgPosition,
  SvgPresetId,
} from '../types/specimen';
import {
  EFFECT_META_MAP,
  STACKABLE_EFFECTS,
  getActiveEffects,
  toggleEffect,
} from '../utils/effects';

type InspectorTab = 'look' | 'effects' | 'svg' | 'type' | 'content' | 'freedraw';

interface CustomizerPanelProps {
  state: CustomizerState;
  onChange: (patch: Partial<CustomizerState>) => void;
  onReset: () => void;
  onRandomize: () => void;
  canUndoFreeDraw?: boolean;
  canRedoFreeDraw?: boolean;
  onUndoFreeDraw?: () => void;
  onRedoFreeDraw?: () => void;
}

const FREE_DRAW_TOOLS: Array<{
  id: FreeDrawTool;
  label: string;
  icon: typeof Pencil;
}> = [
  { id: 'select', label: 'Select', icon: MousePointer2 },
  { id: 'pen', label: 'Pen', icon: Pencil },
  { id: 'marker', label: 'Marker', icon: Highlighter },
  { id: 'line', label: 'Line', icon: Minus },
  { id: 'arrow', label: 'Arrow', icon: ArrowUpRight },
  { id: 'rect', label: 'Box', icon: Square },
  { id: 'ellipse', label: 'Circle', icon: Circle },
  { id: 'triangle', label: 'Triangle', icon: Triangle },
  { id: 'diamond', label: 'Diamond', icon: Diamond },
  { id: 'star', label: 'Star', icon: Star },
  { id: 'heart', label: 'Heart', icon: Heart },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'eraser', label: 'Eraser', icon: Eraser },
];

const CLOSED_SHAPE_TOOLS: FreeDrawTool[] = [
  'rect',
  'ellipse',
  'triangle',
  'diamond',
  'star',
  'heart',
];

const FREE_DRAW_SWATCHES = [
  '#111827',
  '#ffffff',
  '#e03131',
  '#f08c00',
  '#2f9e44',
  '#1971c2',
  '#7048e8',
  '#d6336c',
];

const STYLES: Array<{ id: StylePreset; label: string }> = [
  { id: 'flat', label: 'Flat' },
  { id: 'elevated', label: 'Elevated' },
  { id: 'glass', label: 'Glass' },
  { id: 'outline', label: 'Outline' },
  { id: 'brutalist', label: 'Hard Edge' },
];

export function CustomizerPanel({
  state,
  onChange,
  onReset,
  onRandomize,
  canUndoFreeDraw = false,
  canRedoFreeDraw = false,
  onUndoFreeDraw,
  onRedoFreeDraw,
}: CustomizerPanelProps) {
  const [tab, setTab] = useState<InspectorTab>('look');

  const activeEffects = getActiveEffects(state);
  const freeDrawItems = state.freeDrawItems ?? [];
  const showFillToggle = CLOSED_SHAPE_TOOLS.includes(state.freeDrawTool);

  const tabs: Array<{ id: InspectorTab; label: string }> = [
    { id: 'look', label: 'Look' },
    { id: 'effects', label: activeEffects.length > 0 ? `FX (${activeEffects.length})` : 'Effects' },
    { id: 'svg', label: 'SVG' },
    { id: 'type', label: 'Type' },
    { id: 'content', label: 'Content' },
    { id: 'freedraw', label: 'FreeDraw' },
  ];

  return (
    <aside
      aria-label="Component customizer"
      className="flex flex-col border overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
        borderRadius: 'var(--radius-panel)',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <h3 className="text-xs font-semibold tracking-wide" style={{ color: 'var(--ink-primary)' }}>
          Customize
        </h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onRandomize}
            title="Shuffle curated palette and effect"
            aria-label="Shuffle style"
            className="inline-flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium cursor-pointer transition-colors"
            style={{
              color: 'var(--ink-secondary)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <Shuffle size={13} />
            <span>Shuffle</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            title="Reset component to defaults"
            aria-label="Reset component"
            className="inline-flex h-8 w-8 items-center justify-center cursor-pointer transition-colors"
            style={{
              color: 'var(--ink-secondary)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Customizer sections"
        className="grid grid-cols-6 border-b p-1 gap-1"
        style={{
          borderColor: 'var(--border-hairline)',
          backgroundColor: 'var(--bg-subtle)',
        }}
      >
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className="py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                borderRadius: '6px',
                border: active ? '1px solid var(--border-hairline)' : '1px solid transparent',
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Controls body */}
      <div className="clean-scroll flex flex-col gap-5 overflow-y-auto p-4 lg:max-h-[700px]">
        {tab === 'look' && (
          <>
            {/* Palette presets */}
            <section className="space-y-2.5">
              <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                Quick Palettes
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                {PALETTE_SWATCHES.map((sw) => {
                  const normalPatch = {
                    bgColor: sw.bgColor,
                    gradientStart: sw.gradientStart,
                    gradientEnd: sw.gradientEnd,
                    textColor: sw.textColor,
                    mutedColor: sw.mutedColor,
                    borderColor: sw.borderColor,
                    accentColor: sw.accentColor,
                    accentInk: sw.accentInk,
                    svgColor: sw.accentColor,
                  };
                  const invertedPatch = {
                    bgColor: invertCssColor(sw.bgColor),
                    gradientStart: invertCssColor(sw.gradientStart),
                    gradientEnd: invertCssColor(sw.gradientEnd),
                    textColor: invertCssColor(sw.textColor),
                    mutedColor: invertCssColor(sw.mutedColor),
                    borderColor: invertCssColor(sw.borderColor),
                    accentColor: invertCssColor(sw.accentColor),
                    accentInk: invertCssColor(sw.accentInk),
                    svgColor: invertCssColor(sw.accentColor),
                  };
                  const matchesPatch = (patch: typeof normalPatch) =>
                    state.bgColor.toLowerCase() === patch.bgColor.toLowerCase() &&
                    state.accentColor.toLowerCase() === patch.accentColor.toLowerCase() &&
                    state.textColor.toLowerCase() === patch.textColor.toLowerCase();
                  const active = matchesPatch(normalPatch);
                  const invertedActive = matchesPatch(invertedPatch);
                  const highlighted = active || invertedActive;
                  return (
                    <div
                      key={sw.id}
                      className="flex items-center border transition-colors"
                      style={{
                        borderColor: highlighted ? 'var(--accent)' : 'var(--border-hairline)',
                        borderRadius: 'var(--radius-control)',
                        backgroundColor: highlighted ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                      }}
                    >
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange(normalPatch)}
                        className="flex min-w-0 flex-1 items-center gap-2 py-1.5 pl-2 pr-1 text-left text-[11px] font-medium cursor-pointer transition-opacity hover:opacity-85"
                        style={{ color: 'var(--ink-primary)' }}
                      >
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                          className="shrink-0"
                        >
                          <defs>
                            <clipPath id={`palette-clip-${sw.id}`}>
                              <circle cx="12" cy="12" r="11" />
                            </clipPath>
                          </defs>
                          <g clipPath={`url(#palette-clip-${sw.id})`}>
                            <rect x="0" y="0" width="24" height="24" fill={sw.bgColor} />
                            <g transform="rotate(45 12 12)">
                              <rect x="12" y="-12" width="36" height="48" fill={sw.accentColor} />
                            </g>
                          </g>
                          <circle
                            cx="12"
                            cy="12"
                            r="11"
                            fill="none"
                            stroke="var(--border-strong)"
                            strokeWidth="1"
                          />
                        </svg>
                        <span className="truncate">{sw.name.split(' ')[0]}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Apply inverted ${sw.name} palette`}
                        aria-pressed={invertedActive}
                        title={`Invert ${sw.name} colors`}
                        onClick={() => onChange(invertedPatch)}
                        className="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                        style={
                          invertedActive
                            ? {
                                color: 'var(--accent)',
                                backgroundColor: 'var(--bg-surface)',
                              }
                            : { color: 'var(--ink-muted)' }
                        }
                      >
                        <InvertIcon size={13} active={invertedActive} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Surface & Gradient */}
            <section
              className="space-y-3 border-t pt-4"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                Surface & Gradient
              </div>
              <div
                className="grid grid-cols-3 gap-1 p-1"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                {(['solid', 'linear', 'radial'] as SurfaceMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChange({ surfaceMode: mode })}
                    className="py-1.5 text-xs font-medium capitalize cursor-pointer"
                    style={{
                      backgroundColor: state.surfaceMode === mode ? 'var(--bg-surface)' : 'transparent',
                      color: state.surfaceMode === mode ? 'var(--ink-primary)' : 'var(--ink-muted)',
                      borderRadius: '5px',
                    }}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              {state.surfaceMode === 'solid' ? (
                <ColorField
                  id="color-bg"
                  label="Background"
                  value={state.bgColor}
                  onChange={(bgColor) => onChange({ bgColor })}
                />
              ) : (
                <div className="space-y-2.5">
                  <ColorField
                    id="color-g1"
                    label="Gradient Start"
                    value={state.gradientStart}
                    onChange={(gradientStart) => onChange({ gradientStart })}
                  />
                  <ColorField
                    id="color-g2"
                    label="Gradient End"
                    value={state.gradientEnd}
                    onChange={(gradientEnd) => onChange({ gradientEnd })}
                  />
                  {state.surfaceMode === 'linear' && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="grad-angle" style={{ color: 'var(--ink-secondary)' }}>
                          Angle
                        </label>
                        <span className="font-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                          {state.gradientAngle}°
                        </span>
                      </div>
                      <input
                        id="grad-angle"
                        type="range"
                        min={0}
                        max={360}
                        value={state.gradientAngle}
                        onChange={(e) => onChange({ gradientAngle: Number(e.target.value) })}
                        className="specimen-range"
                      />
                    </div>
                  )}
                </div>
              )}

              <ColorField
                id="color-accent"
                label="Accent"
                value={state.accentColor}
                onChange={(accentColor) => onChange({ accentColor, svgColor: accentColor })}
              />
              <ColorField
                id="color-text"
                label="Text Ink"
                value={state.textColor}
                onChange={(textColor) => onChange({ textColor })}
              />
              <ColorField
                id="color-border"
                label="Border"
                value={state.borderColor}
                onChange={(borderColor) => onChange({ borderColor })}
              />
            </section>

            {/* Style Preset */}
            <section
              className="space-y-2.5 border-t pt-4"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                Style Preset
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        stylePreset: st.id,
                        shadowDepth:
                          st.id === 'brutalist'
                            ? 'hard'
                            : st.id === 'elevated'
                            ? 'soft'
                            : st.id === 'outline'
                            ? 'none'
                            : 'hairline',
                      })
                    }
                    className="border px-2.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: state.stylePreset === st.id ? 'var(--accent)' : 'transparent',
                      color: state.stylePreset === st.id ? 'var(--accent-ink)' : 'var(--ink-secondary)',
                      borderColor: state.stylePreset === st.id ? 'var(--accent)' : 'var(--border-hairline)',
                      borderRadius: 'var(--radius-control)',
                    }}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Geometry */}
            <section
              className="space-y-3 border-t pt-4"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                Geometry & Depth
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="radius-slider" style={{ color: 'var(--ink-secondary)' }}>
                    Corner Radius
                  </label>
                  <span className="font-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                    {state.borderRadius}px
                  </span>
                </div>
                <input
                  id="radius-slider"
                  type="range"
                  min={0}
                  max={28}
                  value={state.borderRadius}
                  onChange={(e) => onChange({ borderRadius: Number(e.target.value) })}
                  className="specimen-range"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="border-width-slider" style={{ color: 'var(--ink-secondary)' }}>
                    Border Width
                  </label>
                  <span className="font-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                    {state.borderWidth}px
                  </span>
                </div>
                <input
                  id="border-width-slider"
                  type="range"
                  min={0}
                  max={4}
                  value={state.borderWidth}
                  onChange={(e) => onChange({ borderWidth: Number(e.target.value) })}
                  className="specimen-range"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs" style={{ color: 'var(--ink-secondary)' }}>
                  Spacing Scale
                </label>
                <div
                  className="grid grid-cols-3 gap-1 p-1"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-control)' }}
                >
                  {(['compact', 'balanced', 'spacious'] as PaddingScale[]).map((pad) => (
                    <button
                      key={pad}
                      type="button"
                      onClick={() => onChange({ paddingScale: pad })}
                      className="py-1.5 text-xs font-medium capitalize cursor-pointer"
                      style={{
                        backgroundColor: state.paddingScale === pad ? 'var(--bg-surface)' : 'transparent',
                        color: state.paddingScale === pad ? 'var(--ink-primary)' : 'var(--ink-muted)',
                        borderRadius: '5px',
                      }}
                    >
                      {pad}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="shadow-select" className="block text-xs" style={{ color: 'var(--ink-secondary)' }}>
                  Shadow Depth
                </label>
                <select
                  id="shadow-select"
                  value={state.shadowDepth}
                  onChange={(e) => onChange({ shadowDepth: e.target.value as ShadowDepth })}
                  className="w-full border px-3 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--ink-primary)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <option value="none">None</option>
                  <option value="hairline">Hairline</option>
                  <option value="soft">Soft Ambient</option>
                  <option value="hard">Hard Offset</option>
                </select>
              </div>
            </section>
          </>
        )}

        {tab === 'effects' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
                  Stackable Effects
                </div>
                <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  Toggle multiple effects to layer them together.
                </div>
              </div>
              {activeEffects.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChange({ effects: [], effect: 'none' })}
                  className="text-[11px] font-medium cursor-pointer hover:underline whitespace-nowrap shrink-0"
                  style={{ color: 'var(--accent)' }}
                >
                  Clear all
                </button>
              )}
            </div>

            {activeEffects.length > 0 && (
              <div
                className="flex flex-wrap gap-1.5 border p-2.5"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                {activeEffects.map((fxId) => (
                  <button
                    key={fxId}
                    type="button"
                    onClick={() => {
                      const next = toggleEffect(activeEffects, fxId);
                      onChange({ effects: next, effect: next[0] ?? 'none' });
                    }}
                    aria-label={`Remove ${EFFECT_META_MAP[fxId].name}`}
                    className="inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] font-medium cursor-pointer transition-colors hover:border-[var(--accent)]"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--ink-primary)',
                      borderRadius: '5px',
                    }}
                  >
                    <span>{EFFECT_META_MAP[fxId].name}</span>
                    <X size={11} style={{ color: 'var(--ink-muted)' }} />
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-1.5">
              {STACKABLE_EFFECTS.map((fx) => {
                const active = activeEffects.includes(fx.id);
                return (
                  <button
                    key={fx.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      const next = toggleEffect(activeEffects, fx.id);
                      onChange({ effects: next, effect: next[0] ?? 'none' });
                    }}
                    className="flex items-center justify-between border px-3 py-2.5 text-left cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                      borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                      borderRadius: 'var(--radius-control)',
                    }}
                  >
                    <div>
                      <div className="text-xs font-semibold" style={{ color: 'var(--ink-primary)' }}>
                        {fx.name}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                        {fx.note}
                      </div>
                    </div>
                    <span
                      className="grid h-5 w-5 shrink-0 place-items-center border"
                      style={{
                        borderRadius: '5px',
                        borderColor: active ? 'var(--accent)' : 'var(--border-strong)',
                        backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                        color: 'var(--accent-ink)',
                      }}
                    >
                      {active && <Check size={12} strokeWidth={2.5} />}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeEffects.length > 0 && (
              <div
                className="space-y-1.5 border-t pt-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex justify-between text-xs">
                  <label htmlFor="fx-intensity" style={{ color: 'var(--ink-secondary)' }}>
                    Combined Intensity
                  </label>
                  <span className="font-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                    {state.effectIntensity}%
                  </span>
                </div>
                <input
                  id="fx-intensity"
                  type="range"
                  min={15}
                  max={100}
                  value={state.effectIntensity}
                  onChange={(e) => onChange({ effectIntensity: Number(e.target.value) })}
                  className="specimen-range"
                />
              </div>
            )}
          </div>
        )}

        {tab === 'svg' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                Inline SVG Library
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {SVG_PRESETS.map((icon) => {
                  const active = state.svgPreset === icon.id;
                  return (
                    <button
                      key={icon.id}
                      type="button"
                      title={icon.name}
                      aria-label={`SVG icon ${icon.name}`}
                      onClick={() =>
                        onChange({
                          svgPreset: icon.id as SvgPresetId,
                          svgPosition: icon.id === 'none' ? 'hidden' : state.svgPosition === 'hidden' ? 'leading' : state.svgPosition,
                        })
                      }
                      className="flex h-10 items-center justify-center border cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                        borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                        color: active ? 'var(--accent)' : 'var(--ink-secondary)',
                        borderRadius: 'var(--radius-control)',
                      }}
                    >
                      {icon.id === 'none' ? (
                        <span className="text-[10px] font-medium">Off</span>
                      ) : (
                        <svg
                          viewBox="0 0 24 24"
                          width="17"
                          height="17"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          dangerouslySetInnerHTML={{ __html: icon.body }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    svgPreset: 'custom',
                    svgPosition: state.svgPosition === 'hidden' ? 'leading' : state.svgPosition,
                  })
                }
                className="w-full border py-1.5 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: state.svgPreset === 'custom' ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                  borderColor: state.svgPreset === 'custom' ? 'var(--accent)' : 'var(--border-hairline)',
                  color: state.svgPreset === 'custom' ? 'var(--accent)' : 'var(--ink-secondary)',
                  borderRadius: 'var(--radius-control)',
                }}
              >
                Use Custom Inline SVG
              </button>
            </div>

            <div
              className="space-y-3 border-t pt-4"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <ColorField
                id="svg-color"
                label="SVG Color"
                value={state.svgColor}
                onChange={(svgColor) => onChange({ svgColor })}
              />
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="svg-size" style={{ color: 'var(--ink-secondary)' }}>Size</label>
                  <span className="font-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>{state.svgSize}px</span>
                </div>
                <input
                  id="svg-size"
                  type="range"
                  min={12}
                  max={44}
                  value={state.svgSize}
                  onChange={(e) => onChange({ svgSize: Number(e.target.value) })}
                  className="specimen-range"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="svg-stroke" style={{ color: 'var(--ink-secondary)' }}>Stroke Width</label>
                  <span className="font-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>{state.svgStrokeWidth}</span>
                </div>
                <input
                  id="svg-stroke"
                  type="range"
                  min={1}
                  max={3}
                  step={0.25}
                  value={state.svgStrokeWidth}
                  onChange={(e) => onChange({ svgStrokeWidth: Number(e.target.value) })}
                  className="specimen-range"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs" style={{ color: 'var(--ink-secondary)' }}>Position</label>
                <div
                  className="grid grid-cols-5 gap-1 p-1"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-control)' }}
                >
                  {(['leading', 'trailing', 'corner', 'free', 'hidden'] as SvgPosition[]).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() =>
                        onChange({
                          svgPosition: pos,
                          ...(pos === 'free' && state.svgPosition !== 'free'
                            ? { svgX: 82, svgY: 16 }
                            : {}),
                        })
                      }
                      className="py-1.5 text-[11px] font-medium capitalize cursor-pointer"
                      style={{
                        backgroundColor: state.svgPosition === pos ? 'var(--bg-surface)' : 'transparent',
                        color: state.svgPosition === pos ? 'var(--ink-primary)' : 'var(--ink-muted)',
                        borderRadius: '5px',
                      }}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                  Tip: drag the SVG directly anywhere on the component in the preview to place it freely—even if it starts inline.
                  {state.svgPosition === 'free' && (
                    <span className="font-code"> ({Math.round(state.svgX)}%, {Math.round(state.svgY)}%)</span>
                  )}
                </p>
              </div>

              {state.svgPreset === 'custom' && (
                <div className="space-y-1.5 pt-2">
                  <label htmlFor="custom-svg-input" className="block text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
                    Custom SVG Markup
                  </label>
                  <textarea
                    id="custom-svg-input"
                    value={state.customSvg}
                    onChange={(e) => onChange({ customSvg: e.target.value })}
                    rows={5}
                    spellCheck={false}
                    className="w-full border p-2.5 font-code text-[11px] leading-relaxed"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--ink-primary)',
                      borderRadius: 'var(--radius-control)',
                    }}
                  />
                  <p className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                    Unsafe tags and event handlers are automatically stripped.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'type' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="block text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                Typeface Family
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'sans', label: 'DM Sans', sample: 'Aa' },
                    { id: 'serif', label: 'Fraunces', sample: 'Aa' },
                    { id: 'display', label: 'Bricolage', sample: 'Aa' },
                    { id: 'mono', label: 'JetBrains Mono', sample: 'Aa' },
                  ] as Array<{ id: FontChoice; label: string; sample: string }>
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onChange({ fontFamily: f.id })}
                    className="flex flex-col items-start border p-2.5 cursor-pointer"
                    style={{
                      backgroundColor: state.fontFamily === f.id ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                      borderColor: state.fontFamily === f.id ? 'var(--accent)' : 'var(--border-hairline)',
                      borderRadius: 'var(--radius-control)',
                    }}
                  >
                    <span className="text-lg font-semibold" style={{ color: 'var(--ink-primary)' }}>
                      {f.sample}
                    </span>
                    <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                      {f.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 border-t pt-4" style={{ borderColor: 'var(--border-hairline)' }}>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="type-scale" style={{ color: 'var(--ink-secondary)' }}>Type Scale</label>
                  <span className="font-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>{state.fontScale}%</span>
                </div>
                <input
                  id="type-scale"
                  type="range"
                  min={80}
                  max={125}
                  value={state.fontScale}
                  onChange={(e) => onChange({ fontScale: Number(e.target.value) })}
                  className="specimen-range"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="type-weight" style={{ color: 'var(--ink-secondary)' }}>Weight</label>
                  <span className="font-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>{state.fontWeight}</span>
                </div>
                <input
                  id="type-weight"
                  type="range"
                  min={400}
                  max={700}
                  step={100}
                  value={state.fontWeight}
                  onChange={(e) => onChange({ fontWeight: Number(e.target.value) })}
                  className="specimen-range"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="type-tracking" style={{ color: 'var(--ink-secondary)' }}>Letter Spacing</label>
                  <span className="font-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>{state.letterSpacing.toFixed(2)}em</span>
                </div>
                <input
                  id="type-tracking"
                  type="range"
                  min={-0.05}
                  max={0.12}
                  step={0.01}
                  value={state.letterSpacing}
                  onChange={(e) => onChange({ letterSpacing: Number(e.target.value) })}
                  className="specimen-range"
                />
              </div>
            </div>
          </div>
        )}

        {tab === 'content' && (
          <div className="space-y-3">
            <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
              Editable Copy & Values
            </div>
            {(
              [
                { key: 'label', label: 'Kicker / Label' },
                { key: 'title', label: 'Heading / Primary Text' },
                { key: 'description', label: 'Supporting Copy', multiline: true },
                { key: 'ctaText', label: 'Action / Button Text' },
                { key: 'secondaryText', label: 'Secondary Meta' },
                { key: 'metricValue', label: 'Metric / Value' },
              ] as Array<{ key: keyof CustomizerState; label: string; multiline?: boolean }>
            ).map((field) => (
              <div key={field.key} className="space-y-1">
                <label
                  htmlFor={`field-${field.key}`}
                  className="block text-xs font-medium"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {field.label}
                </label>
                {field.multiline ? (
                  <textarea
                    id={`field-${field.key}`}
                    rows={3}
                    value={String(state[field.key])}
                    onChange={(e) => onChange({ [field.key]: e.target.value })}
                    className="w-full border px-3 py-2 text-xs leading-relaxed"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--ink-primary)',
                      borderRadius: 'var(--radius-control)',
                    }}
                  />
                ) : (
                  <input
                    id={`field-${field.key}`}
                    type="text"
                    value={String(state[field.key])}
                    onChange={(e) => onChange({ [field.key]: e.target.value })}
                    className="w-full border px-3 py-2 text-xs"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--ink-primary)',
                      borderRadius: 'var(--radius-control)',
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'freedraw' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                Draw {freeDrawItems.length > 0 ? `· ${freeDrawItems.length} item${freeDrawItems.length === 1 ? '' : 's'}` : ''}
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                Pick a tool, then draw directly on the component in the preview. Select lets you move or delete marks; Eraser removes marks on click.
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {FREE_DRAW_TOOLS.map((tool) => {
                  const Icon = tool.icon;
                  const active = state.freeDrawTool === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      title={tool.label}
                      aria-label={`FreeDraw tool ${tool.label}`}
                      aria-pressed={active}
                      onClick={() => onChange({ freeDrawTool: tool.id })}
                      className="flex flex-col items-center justify-center gap-1 border px-1 py-2 text-[10px] font-medium cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                        borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                        color: active ? 'var(--accent)' : 'var(--ink-secondary)',
                        borderRadius: 'var(--radius-control)',
                      }}
                    >
                      <Icon size={15} />
                      <span className="leading-none">{tool.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="space-y-3 border-t pt-4"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <ColorField
                id="fd-color"
                label="Ink Color"
                value={state.freeDrawColor}
                onChange={(freeDrawColor) => onChange({ freeDrawColor })}
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {FREE_DRAW_SWATCHES.map((swatch) => {
                  const active = state.freeDrawColor.toLowerCase() === swatch;
                  return (
                    <button
                      key={swatch}
                      type="button"
                      title={swatch}
                      aria-label={`Ink color ${swatch}`}
                      onClick={() => onChange({ freeDrawColor: swatch })}
                      className="h-5 w-5 rounded-full border cursor-pointer transition-transform hover:scale-110"
                      style={{
                        backgroundColor: swatch,
                        borderColor: active ? 'var(--accent)' : 'var(--border-strong)',
                        boxShadow: active ? '0 0 0 2px var(--accent-soft)' : undefined,
                      }}
                    />
                  );
                })}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="fd-stroke" style={{ color: 'var(--ink-secondary)' }}>Stroke Width</label>
                  <span className="font-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>{state.freeDrawStrokeWidth}px</span>
                </div>
                <input
                  id="fd-stroke"
                  type="range"
                  min={1}
                  max={16}
                  step={1}
                  value={state.freeDrawStrokeWidth}
                  onChange={(e) => onChange({ freeDrawStrokeWidth: Number(e.target.value) })}
                  className="specimen-range"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="fd-opacity" style={{ color: 'var(--ink-secondary)' }}>Opacity</label>
                  <span className="font-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>{state.freeDrawOpacity}%</span>
                </div>
                <input
                  id="fd-opacity"
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  value={state.freeDrawOpacity}
                  onChange={(e) => onChange({ freeDrawOpacity: Number(e.target.value) })}
                  className="specimen-range"
                />
              </div>

              {showFillToggle && (
                <label
                  className="flex items-center justify-between gap-2 border px-2.5 py-2 text-xs cursor-pointer"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    borderRadius: 'var(--radius-control)',
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  <span>Soft fill inside shapes</span>
                  <input
                    type="checkbox"
                    checked={state.freeDrawFill}
                    onChange={(e) => onChange({ freeDrawFill: e.target.checked })}
                    className="cursor-pointer accent-[var(--accent)]"
                  />
                </label>
              )}
            </div>

            {state.freeDrawTool === 'text' && (
              <div
                className="space-y-3 border-t pt-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="space-y-1">
                  <label htmlFor="fd-text" className="block text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
                    Text to Place
                  </label>
                  <input
                    id="fd-text"
                    type="text"
                    value={state.freeDrawText}
                    maxLength={200}
                    onChange={(e) => onChange({ freeDrawText: e.target.value })}
                    className="w-full border px-3 py-2 text-xs"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--ink-primary)',
                      borderRadius: 'var(--radius-control)',
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="fd-font-size" style={{ color: 'var(--ink-secondary)' }}>Text Size</label>
                    <span className="font-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>{state.freeDrawFontSize}px</span>
                  </div>
                  <input
                    id="fd-font-size"
                    type="range"
                    min={10}
                    max={96}
                    step={1}
                    value={state.freeDrawFontSize}
                    onChange={(e) => onChange({ freeDrawFontSize: Number(e.target.value) })}
                    className="specimen-range"
                  />
                </div>
                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                  Click anywhere on the component in the preview to stamp the text.
                </p>
              </div>
            )}

            <div
              className="space-y-2 border-t pt-4"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onUndoFreeDraw}
                  disabled={!canUndoFreeDraw}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 border px-2 py-2 text-[11px] font-medium cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--ink-secondary)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <Undo2 size={13} />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={onRedoFreeDraw}
                  disabled={!canRedoFreeDraw}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 border px-2 py-2 text-[11px] font-medium cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--ink-secondary)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <Redo2 size={13} />
                  Redo
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ freeDrawItems: [] })}
                  disabled={freeDrawItems.length === 0}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 border px-2 py-2 text-[11px] font-medium cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--ink-secondary)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <Trash2 size={13} />
                  Clear
                </button>
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                With Select active, drag a mark to reposition it and press Delete or Backspace to remove it. Everything you add is saved with the component and included in copied/exported code.
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
