import { SpecimenComponentDef } from '../types/specimen';

interface CatalogPreviewThumbProps {
  component: SpecimenComponentDef;
}

/**
 * Lightweight, zero-iframe visual specimen preview rendered natively with CSS
 * and inline SVG so all 18 catalog tiles stay razor-sharp and instant.
 */
export function CatalogPreviewThumb({ component }: CatalogPreviewThumbProps) {
  const accent = 'var(--accent)';
  const accentInk = 'var(--accent-ink)';
  const surface = 'var(--bg-surface)';
  const ink = 'var(--ink-primary)';
  const muted = 'var(--ink-muted)';
  const line = 'var(--border-hairline)';

  switch (component.id) {
    case 'tactile-button':
      return (
        <div
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
          style={{
            background: accent,
            color: accentInk,
            borderRadius: 'var(--radius-control)',
            boxShadow: '0 6px 18px -6px var(--accent)',
          }}
        >
          <span>Publish Release</span>
          <span aria-hidden="true">→</span>
        </div>
      );

    case 'metric-stat':
      return (
        <div
          className="w-full max-w-[210px] border p-3.5"
          style={{ background: surface, borderColor: line, borderRadius: 'var(--radius-control)' }}
        >
          <div className="text-[11px]" style={{ color: muted }}>Net Retention</div>
          <div className="font-display text-2xl font-semibold tabular-nums" style={{ color: ink }}>
            118.4%
          </div>
          <svg viewBox="0 0 180 28" className="mt-2 h-6 w-full" fill="none" aria-hidden="true">
            <path d="M2 23 L34 18 L64 20 L98 12 L134 14 L178 4" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'command-search':
      return (
        <div
          className="flex w-full max-w-[230px] items-center justify-between gap-2 border px-3 py-2 text-xs"
          style={{ background: surface, borderColor: line, borderRadius: 'var(--radius-control)', color: muted }}
        >
          <span className="truncate">Search components...</span>
          <kbd
            className="font-code border px-1.5 py-0.5 text-[10px] whitespace-nowrap"
            style={{ borderColor: line, borderRadius: '4px', color: ink }}
          >
            ⌘ K
          </kbd>
        </div>
      );

    case 'pricing-tier':
      return (
        <div
          className="w-full max-w-[195px] border p-3.5"
          style={{ background: surface, borderColor: line, borderRadius: 'var(--radius-control)' }}
        >
          <div className="text-[10px]" style={{ color: muted }}>Studio Edition</div>
          <div className="mt-0.5 flex items-baseline gap-1">
            <span className="text-xl font-bold tabular-nums" style={{ color: ink }}>$48</span>
            <span className="text-[10px]" style={{ color: muted }}>/ month</span>
          </div>
          <div
            className="mt-2.5 h-6 w-full flex items-center justify-center text-[10px] font-semibold"
            style={{ background: accent, color: accentInk, borderRadius: '4px' }}
          >
            Start trial
          </div>
        </div>
      );

    case 'accordion-faq':
      return (
        <div
          className="w-full max-w-[225px] border text-[11px]"
          style={{ background: surface, borderColor: line, borderRadius: 'var(--radius-control)' }}
        >
          <div className="flex items-center justify-between px-3 py-2 font-medium" style={{ color: ink }}>
            <span>Zero dependencies?</span>
            <span aria-hidden="true">−</span>
          </div>
          <div className="border-t px-3 py-2 text-[10px]" style={{ borderColor: line, color: muted }}>
            Works out of the box everywhere.
          </div>
          <div className="flex items-center justify-between border-t px-3 py-2" style={{ borderColor: line, color: muted }}>
            <span>Dark mode ready?</span>
            <span aria-hidden="true">+</span>
          </div>
        </div>
      );

    case 'toast-notice':
      return (
        <div
          className="flex w-full max-w-[235px] items-center justify-between gap-2 border px-3 py-2.5"
          style={{ background: surface, borderColor: line, borderRadius: 'var(--radius-control)' }}
        >
          <div className="min-w-0">
            <div className="text-[10px] font-semibold" style={{ color: accent }}>Saved · Now</div>
            <div className="truncate text-[11px] font-medium" style={{ color: ink }}>
              Theme tokens copied
            </div>
          </div>
          <span className="text-[11px] font-semibold" style={{ color: accent }}>Undo</span>
        </div>
      );

    case 'segmented-tabs':
      return (
        <div
          className="grid w-full max-w-[230px] grid-cols-3 gap-1 border p-1 text-[11px] font-medium"
          style={{ background: surface, borderColor: line, borderRadius: 'var(--radius-control)' }}
        >
          <div className="py-1.5 text-center" style={{ background: accent, color: accentInk, borderRadius: '4px' }}>
            Tokens
          </div>
          <div className="py-1.5 text-center" style={{ color: muted }}>Layout</div>
          <div className="py-1.5 text-center" style={{ color: muted }}>Motion</div>
        </div>
      );

    case 'editorial-quote':
      return (
        <div
          className="w-full max-w-[235px] border-y py-3 text-center"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <p className="font-display text-sm italic leading-snug" style={{ color: ink }}>
            “Quiet on first glance, effortless on the hundredth.”
          </p>
          <div className="mt-1.5 text-[10px]" style={{ color: muted }}>Monograph No. 04</div>
        </div>
      );

    case 'breadcrumb-trail':
      return (
        <div
          className="flex items-center gap-2 border px-3 py-2 text-[11px]"
          style={{ background: surface, borderColor: line, borderRadius: 'var(--radius-control)' }}
        >
          <span style={{ color: muted }}>Library</span>
          <span style={{ color: 'var(--border-strong)' }}>/</span>
          <span style={{ color: muted }}>Tokens</span>
          <span style={{ color: 'var(--border-strong)' }}>/</span>
          <span className="font-semibold" style={{ color: ink }}>Color</span>
        </div>
      );

    case 'empty-state':
      return (
        <div
          className="flex w-full max-w-[210px] flex-col items-center border border-dashed px-4 py-4 text-center"
          style={{ borderColor: 'var(--border-strong)', borderRadius: 'var(--radius-control)' }}
        >
          <div
            className="mb-2 grid h-8 w-8 place-items-center rounded-full border text-xs"
            style={{ borderColor: line, background: 'var(--accent-soft)', color: accent }}
          >
            +
          </div>
          <div className="text-[11px] font-semibold" style={{ color: ink }}>No saved items yet</div>
          <div className="text-[10px]" style={{ color: muted }}>Bookmark components</div>
        </div>
      );

    case 'split-compare':
      return (
        <div
          className="relative h-20 w-full max-w-[230px] overflow-hidden border"
          style={{ borderColor: line, borderRadius: 'var(--radius-control)', background: 'var(--bg-inset)' }}
        >
          <div
            className="absolute inset-y-0 left-0 w-1/2"
            style={{ background: 'var(--accent-soft)' }}
          />
          <div
            className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2"
            style={{ background: accent }}
          />
          <div
            className="absolute left-1/2 top-1/2 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[10px] font-bold"
            style={{ background: accent, color: accentInk }}
          >
            ↔
          </div>
          <span className="absolute left-2 top-2 text-[9px] font-semibold" style={{ color: ink }}>Before</span>
          <span className="absolute right-2 top-2 text-[9px] font-semibold" style={{ color: muted }}>After</span>
        </div>
      );

    case 'radial-gauge':
      return (
        <div className="relative grid h-20 w-20 place-items-center">
          <svg viewBox="0 0 80 80" className="h-20 w-20" aria-hidden="true">
            <circle cx="40" cy="40" r="32" fill="none" stroke="var(--border-hairline)" strokeWidth="6" />
            <circle
              cx="40"
              cy="40"
              r="32"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="201"
              strokeDashoffset="44"
              transform="rotate(-90 40 40)"
            />
          </svg>
          <span className="font-code absolute text-sm font-semibold tabular-nums" style={{ color: ink }}>
            78%
          </span>
        </div>
      );

    case 'step-timeline':
      return (
        <div className="flex flex-col gap-2 text-[11px]">
          <div className="flex items-center gap-2.5">
            <span className="grid h-5 w-5 place-items-center rounded-full text-[10px] font-semibold" style={{ background: accent, color: accentInk }}>1</span>
            <span style={{ color: ink, fontWeight: 500 }}>Pick component</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-5 w-5 place-items-center rounded-full border text-[10px] font-semibold" style={{ borderColor: accent, color: accent }}>2</span>
            <span style={{ color: muted }}>Tune tokens</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-5 w-5 place-items-center rounded-full border text-[10px]" style={{ borderColor: line, color: muted }}>3</span>
            <span style={{ color: muted }}>Paste code</span>
          </div>
        </div>
      );

    case 'keycap-combo':
      return (
        <div className="flex items-center gap-1.5 font-code text-xs font-semibold">
          {['⌘', 'Shift', 'K'].map((k, idx) => (
            <div key={k} className="flex items-center gap-1.5">
              <kbd
                className="border border-b-[3px] px-2.5 py-1.5"
                style={{
                  background: idx === 2 ? accent : surface,
                  color: idx === 2 ? accentInk : ink,
                  borderColor: idx === 2 ? accent : 'var(--border-strong)',
                  borderRadius: '6px',
                }}
              >
                {k}
              </kbd>
              {idx < 2 && <span style={{ color: muted }}>+</span>}
            </div>
          ))}
        </div>
      );

    case 'magnetic-card':
      return (
        <div
          className="w-full max-w-[205px] border p-3.5"
          style={{
            background: 'linear-gradient(135deg, var(--bg-surface), var(--accent-soft))',
            borderColor: line,
            borderRadius: 'var(--radius-control)',
            transform: 'perspective(400px) rotateY(-8deg) rotateX(4deg)',
          }}
        >
          <div className="text-[10px]" style={{ color: muted }}>Field Study 09</div>
          <div className="font-display mt-0.5 text-sm font-semibold" style={{ color: ink }}>
            Magnetic Depth
          </div>
          <div className="mt-2 h-1.5 w-12" style={{ background: accent, borderRadius: '999px' }} />
        </div>
      );

    case 'ticket-stub':
      return (
        <div
          className="grid w-full max-w-[235px] grid-cols-[1fr_54px] border"
          style={{ background: surface, borderColor: line, borderRadius: '8px' }}
        >
          <div className="p-3">
            <div className="text-[9px] font-semibold" style={{ color: accent }}>Admit One</div>
            <div className="font-display text-xs font-semibold leading-tight" style={{ color: ink }}>
              Systems Summit
            </div>
            <div className="mt-1.5 font-code text-[9px]" style={{ color: muted }}>Seat 14A</div>
          </div>
          <div
            className="flex items-center justify-center border-l border-dashed px-2"
            style={{ borderColor: 'var(--border-strong)', background: 'var(--bg-subtle)' }}
          >
            <svg viewBox="0 0 24 44" className="h-10 w-5" aria-hidden="true">
              <rect x="0" y="0" width="24" height="3" fill="currentColor" />
              <rect x="0" y="6" width="24" height="1.5" fill="currentColor" />
              <rect x="0" y="11" width="24" height="4" fill="currentColor" />
              <rect x="0" y="19" width="24" height="2" fill="currentColor" />
              <rect x="0" y="25" width="24" height="5" fill="currentColor" />
              <rect x="0" y="34" width="24" height="2" fill="currentColor" />
              <rect x="0" y="39" width="24" height="4" fill="currentColor" />
            </svg>
          </div>
        </div>
      );

    case 'grain-banner':
      return (
        <div
          className="relative w-full max-w-[235px] overflow-hidden border p-3.5"
          style={{
            background: 'linear-gradient(120deg, var(--bg-surface), var(--accent-soft))',
            borderColor: line,
            borderRadius: 'var(--radius-control)',
          }}
        >
          <div className="font-display text-sm font-semibold leading-snug" style={{ color: ink }}>
            SVG Grain Surface
          </div>
          <div className="mt-1 text-[10px]" style={{ color: muted }}>
            Zero raster image weight
          </div>
        </div>
      );

    case 'bento-spotlight':
    default:
      return (
        <div
          className="stage-grid-bg w-full max-w-[235px] border p-3.5"
          style={{
            backgroundColor: surface,
            borderColor: line,
            borderRadius: 'var(--radius-control)',
          }}
        >
          <div className="text-[10px] font-medium" style={{ color: accent }}>Design System</div>
          <div className="font-display mt-0.5 text-sm font-semibold" style={{ color: ink }}>
            Copy once, theme all
          </div>
          <div className="mt-2 h-5 w-20" style={{ background: accent, borderRadius: '4px' }} />
        </div>
      );
  }
}
