import { Pipette, X } from 'lucide-react';
import {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

interface ColorFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (hex: string) => void;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface HSV {
  h: number;
  s: number;
  v: number;
}

type PickerPlacement = 'top' | 'bottom';

const PANEL_WIDTH = 272;
const VIEWPORT_MARGIN = 10;
const ANCHOR_GAP = 8;

const PICKER_PRESETS = [
  '#111827',
  '#4a4640',
  '#6f6a61',
  '#b5382a',
  '#e5a93c',
  '#f08c00',
  '#f97316',
  '#e03131',
  '#d6336c',
  '#7048e8',
  '#1e4fb3',
  '#0ea5e9',
  '#145b48',
  '#2f9e44',
  '#64748b',
  '#f2ede4',
  '#ffffff',
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalizeHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    const expanded = raw
      .split('')
      .map((c) => c + c)
      .join('');
    return `#${expanded.toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return `#${raw.toLowerCase()}`;
  }
  return null;
}

function hexToRgb(hex: string): RGB | null {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

function rgbToHex(rgb: RGB): string {
  const byte = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${byte(rgb.r)}${byte(rgb.g)}${byte(rgb.b)}`;
}

function rgbToHsv({ r, g, b }: RGB): HSV {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta) % 6;
    else if (max === gn) h = (bn - rn) / delta + 2;
    else h = (rn - gn) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : delta / max, v: max };
}

function hsvToRgb({ h, s, v }: HSV): RGB {
  const hue = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = v - c;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hue < 60) [rp, gp, bp] = [c, x, 0];
  else if (hue < 120) [rp, gp, bp] = [x, c, 0];
  else if (hue < 180) [rp, gp, bp] = [0, c, x];
  else if (hue < 240) [rp, gp, bp] = [0, x, c];
  else if (hue < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return { r: (rp + m) * 255, g: (gp + m) * 255, b: (bp + m) * 255 };
}

function hsvToHex(hsv: HSV): string {
  return rgbToHex(hsvToRgb(hsv));
}

function colorToHsv(value: string): HSV {
  const rgb = hexToRgb(value);
  return rgb ? rgbToHsv(rgb) : { h: 220, s: 0.7, v: 0.8 };
}

function supportsEyeDropper(): boolean {
  return typeof window !== 'undefined' && 'EyeDropper' in window;
}

export function ColorField({ id, label, value, onChange }: ColorFieldProps) {
  const [open, setOpen] = useState(false);
  const [hsv, setHsv] = useState<HSV>(() => colorToHsv(value));
  const [hexDraft, setHexDraft] = useState(value);
  const [position, setPosition] = useState<{
    left: number;
    top: number;
    placement: PickerPlacement;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const svRef = useRef<HTMLDivElement>(null);
  const lastEmittedRef = useRef<string | null>(null);

  const currentHex = hsvToHex(hsv);
  const swatchBackground = normalizeHex(value) ?? value;

  useEffect(() => {
    if (lastEmittedRef.current && lastEmittedRef.current === normalizeHex(value)) {
      // Our own update echoed back through props; consume the marker so a
      // later external change back to this shade still syncs the picker.
      lastEmittedRef.current = null;
      return;
    }
    lastEmittedRef.current = null;
    const rgb = hexToRgb(value);
    if (rgb) {
      setHsv(rgbToHsv(rgb));
    }
    setHexDraft(value);
  }, [value]);

  const emitHex = useCallback(
    (hex: string) => {
      const normalized = normalizeHex(hex);
      if (!normalized) return;
      lastEmittedRef.current = normalized;
      setHexDraft(normalized);
      onChange(normalized);
    },
    [onChange]
  );

  const updateHsv = useCallback(
    (next: HSV) => {
      const rounded: HSV = {
        h: clamp(next.h, 0, 360),
        s: clamp(next.s, 0, 1),
        v: clamp(next.v, 0, 1),
      };
      setHsv(rounded);
      const hex = hsvToHex(rounded);
      lastEmittedRef.current = hex;
      setHexDraft(hex);
      onChange(hex);
    },
    [onChange]
  );

  // Smart positioning: keep the entire picker inside the viewport. Prefer
  // opening below the trigger, flip above when cramped, and clamp both axes
  // so edge-of-screen triggers never cut the panel off.
  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger) return;
    const anchor = trigger.getBoundingClientRect();
    const panelWidth = panel?.offsetWidth || PANEL_WIDTH;
    const panelHeight = panel?.offsetHeight || 360;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    const maxLeft = Math.max(VIEWPORT_MARGIN, viewportWidth - panelWidth - VIEWPORT_MARGIN);
    const clampedLeft = clamp(
      anchor.right - panelWidth,
      VIEWPORT_MARGIN,
      maxLeft
    );

    const spaceBelow = viewportHeight - anchor.bottom - ANCHOR_GAP - VIEWPORT_MARGIN;
    const spaceAbove = anchor.top - ANCHOR_GAP - VIEWPORT_MARGIN;
    let placement: PickerPlacement = 'bottom';
    if (spaceBelow >= panelHeight) {
      placement = 'bottom';
    } else if (spaceAbove >= panelHeight) {
      placement = 'top';
    } else {
      placement = spaceBelow >= spaceAbove ? 'bottom' : 'top';
    }

    const rawTop =
      placement === 'top'
        ? anchor.top - ANCHOR_GAP - panelHeight
        : anchor.bottom + ANCHOR_GAP;
    const maxTop = Math.max(VIEWPORT_MARGIN, viewportHeight - panelHeight - VIEWPORT_MARGIN);
    const clampedTop = clamp(rawTop, VIEWPORT_MARGIN, maxTop);

    setPosition((prev) =>
      prev &&
      prev.left === clampedLeft &&
      prev.top === clampedTop &&
      prev.placement === placement
        ? prev
        : { left: clampedLeft, top: clampedTop, placement }
    );
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    const onViewportChange = () => updatePosition();
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const updateSvFromPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = svRef.current?.getBoundingClientRect();
    if (!rect) return;
    const s = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const v = 1 - clamp((event.clientY - rect.top) / rect.height, 0, 1);
    updateHsv({ ...hsv, s, v });
  };

  const handleSvPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic pointer events may not support capture.
    }
    updateSvFromPointer(event);
  };

  const handleSvPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    let captured = false;
    try {
      captured = event.currentTarget.hasPointerCapture(event.pointerId);
    } catch {
      captured = false;
    }
    if (captured || event.buttons === 1) {
      updateSvFromPointer(event);
    }
  };

  const handleSvKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.1 : 0.02;
    let next = hsv;
    if (event.key === 'ArrowLeft') next = { ...hsv, s: clamp(hsv.s - step, 0, 1) };
    else if (event.key === 'ArrowRight') next = { ...hsv, s: clamp(hsv.s + step, 0, 1) };
    else if (event.key === 'ArrowUp') next = { ...hsv, v: clamp(hsv.v + step, 0, 1) };
    else if (event.key === 'ArrowDown') next = { ...hsv, v: clamp(hsv.v - step, 0, 1) };
    else return;
    event.preventDefault();
    updateHsv(next);
  };

  const handleHexDraft = (raw: string) => {
    setHexDraft(raw);
    const normalized = normalizeHex(raw);
    if (!normalized) return;
    const rgb = hexToRgb(normalized);
    if (!rgb) return;
    lastEmittedRef.current = normalized;
    setHsv(rgbToHsv(rgb));
    onChange(normalized);
  };

  const commitHexDraft = () => {
    const normalized = normalizeHex(hexDraft);
    if (normalized) {
      emitHex(normalized);
    } else {
      setHexDraft(value);
    }
  };

  const handleEyeDropper = async () => {
    const EyeDropperCtor = (
      window as unknown as {
        EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
      }
    ).EyeDropper;
    if (!EyeDropperCtor) return;
    try {
      const result = await new EyeDropperCtor().open();
      const picked = normalizeHex(result.sRGBHex);
      if (picked) {
        const rgb = hexToRgb(picked);
        if (rgb) setHsv(rgbToHsv(rgb));
        emitHex(picked);
      }
    } catch {
      // User cancelled the eyedropper.
    }
  };

  const panel = open ? (
    <div
      ref={panelRef}
      role="dialog"
      aria-label={`${label} color picker`}
      className="color-picker-panel fixed z-[80] border p-3"
      data-placement={position?.placement ?? 'bottom'}
      style={{
        left: position?.left ?? 0,
        top: position?.top ?? 0,
        width: PANEL_WIDTH,
        maxHeight: 'calc(100vh - 20px)',
        overflowY: 'auto',
        visibility: position ? 'visible' : 'hidden',
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-strong)',
        borderRadius: 'var(--radius-panel)',
        color: 'var(--ink-primary)',
        boxShadow: '0 18px 45px -18px rgba(0, 0, 0, 0.45), 0 2px 8px rgba(0, 0, 0, 0.08)',
      }}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="h-4 w-4 shrink-0 rounded-full border"
            style={{
              background: swatchBackground,
              borderColor: 'var(--border-strong)',
            }}
          />
          <span className="truncate text-xs font-semibold" style={{ color: 'var(--ink-primary)' }}>
            {label}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            triggerRef.current?.focus();
          }}
          aria-label={`Close ${label} color picker`}
          className="inline-flex h-6 w-6 items-center justify-center rounded-md cursor-pointer"
          style={{ color: 'var(--ink-muted)' }}
        >
          <X size={13} />
        </button>
      </div>

      <div
        ref={svRef}
        role="slider"
        tabIndex={0}
        aria-label={`${label} saturation and brightness`}
        aria-valuetext={`Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
        onPointerDown={handleSvPointerDown}
        onPointerMove={handleSvPointerMove}
        onKeyDown={handleSvKeyDown}
        className="relative h-32 w-full cursor-crosshair touch-none overflow-hidden rounded-lg border select-none focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{
          borderColor: 'var(--border-hairline)',
          backgroundColor: `hsl(${hsv.h} 100% 50%)`,
          backgroundImage:
            'linear-gradient(to top, #000, rgba(0, 0, 0, 0)), linear-gradient(to right, #fff, rgba(255, 255, 255, 0))',
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
          style={{
            left: `${hsv.s * 100}%`,
            top: `${(1 - hsv.v) * 100}%`,
            backgroundColor: currentHex,
            boxShadow: '0 0 0 1px rgba(0,0,0,0.45), 0 2px 6px rgba(0,0,0,0.3)',
          }}
        />
      </div>

      <div className="mt-3 space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
          <span>Hue</span>
          <span className="font-code tabular-nums">{Math.round(hsv.h)}°</span>
        </div>
        <input
          type="range"
          min={0}
          max={360}
          step={1}
          value={Math.round(hsv.h)}
          aria-label={`${label} hue`}
          onChange={(e) => updateHsv({ ...hsv, h: Number(e.target.value) })}
          className="graft-hue-slider"
          style={{ '--hue': String(hsv.h) } as CSSProperties}
        />
      </div>

      <div className="mt-3 flex items-center gap-1.5">
        <div
          className="flex flex-1 items-center gap-1.5 border px-2 py-1.5"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-canvas)',
            borderRadius: 'var(--radius-control)',
          }}
        >
          <span className="font-code text-[11px]" style={{ color: 'var(--ink-muted)' }}>
            #
          </span>
          <input
            type="text"
            value={hexDraft.replace(/^#/, '')}
            onChange={(e) => handleHexDraft(e.target.value)}
            onBlur={commitHexDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitHexDraft();
                (e.target as HTMLInputElement).blur();
              }
            }}
            spellCheck={false}
            autoComplete="off"
            aria-label={`${label} hex value`}
            maxLength={7}
            className="w-full min-w-0 bg-transparent font-code text-[11px] uppercase outline-none"
            style={{ color: 'var(--ink-primary)' }}
          />
        </div>
        {supportsEyeDropper() && (
          <button
            type="button"
            onClick={handleEyeDropper}
            title="Pick a color from the screen"
            aria-label="Pick color from screen"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center border cursor-pointer"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-canvas)',
              color: 'var(--ink-secondary)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <Pipette size={13} />
          </button>
        )}
      </div>

      <div className="mt-3">
        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
          Swatches
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {PICKER_PRESETS.map((preset) => {
            const active = normalizeHex(value) === preset;
            return (
              <button
                key={preset}
                type="button"
                title={preset.toUpperCase()}
                aria-label={`Set color ${preset}`}
                aria-pressed={active}
                onClick={() => {
                  const rgb = hexToRgb(preset);
                  if (rgb) setHsv(rgbToHsv(rgb));
                  emitHex(preset);
                }}
                className="h-6 w-full rounded-md border cursor-pointer transition-transform hover:scale-105"
                style={{
                  backgroundColor: preset,
                  borderColor: active ? 'var(--accent)' : 'var(--border-strong)',
                  boxShadow: active ? '0 0 0 2px var(--accent-soft)' : undefined,
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  ) : null;

  return (
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={id} className="text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
        {label}
      </label>
      <div className="flex items-center gap-2">
        <span className="font-code text-[11px] uppercase" style={{ color: 'var(--ink-muted)' }}>
          {value}
        </span>
        <button
          ref={triggerRef}
          id={id}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={`${label} color ${value}`}
          className="group relative inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{
            borderColor: open ? 'var(--accent)' : 'var(--border-strong)',
            backgroundColor: 'var(--bg-surface)',
            boxShadow: open ? '0 0 0 2px var(--accent-soft)' : undefined,
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[2px] rounded-full"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              backgroundImage:
                'linear-gradient(45deg, var(--border-hairline) 25%, transparent 25%, transparent 75%, var(--border-hairline) 75%), linear-gradient(45deg, var(--border-hairline) 25%, transparent 25%, transparent 75%, var(--border-hairline) 75%)',
              backgroundPosition: '0 0, 3px 3px',
              backgroundSize: '6px 6px',
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[2px] rounded-full"
            style={{ backgroundColor: swatchBackground }}
          />
        </button>
      </div>
      {panel && typeof document !== 'undefined' ? createPortal(panel, document.body) : null}
    </div>
  );
}
