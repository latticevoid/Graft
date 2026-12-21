import { ArrowRight, Check, Copy, RotateCcw } from 'lucide-react';
import {
  type MouseEvent as ReactMouseEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { CopyableFrame } from './components/CopyableFrame';
import { CopyToast, ToastNotice } from './components/CopyToast';
import { EditorView } from './components/EditorView';
import { GraftMark } from './components/GraftLogo';
import { InvertIcon } from './components/InvertIcon';
import { LiveShowcaseComponent } from './components/LiveShowcaseComponent';
import { ScrollReveal } from './components/ScrollReveal';
import { SiteKitModal } from './components/SiteKitModal';
import { TopBar } from './components/TopBar';
import {
  COMPONENT_MAP,
  SPECIMEN_COMPONENTS,
  buildDefaultState,
} from './data/components';
import {
  PALETTE_SWATCHES,
  THEMES,
  THEME_MAP,
  applyThemeTokensToElement,
  clearInlineThemeTokens,
  invertThemeTokens,
  withThemeInversion,
} from './data/themes';
import {
  CodeFormat,
  CustomizerState,
  EffectId,
  ThemeDefinition,
  ThemeId,
} from './types/specimen';
import {
  buildPreviewDocument,
  buildRawPreviewDocument,
  generateCode,
} from './utils/codeGenerator';
import { getActiveEffects } from './utils/effects';
import { sanitizeFreeDrawItems } from './utils/freeDraw';
import { animateInvertReveal } from './utils/invertTransition';
import { copyTextSafely, formatCopyToast } from './utils/motion';
import { getSiteKitCode } from './utils/siteKit';

const STORAGE_THEME_KEY = 'specimen_theme_v2';
const STORAGE_INVERT_KEY = 'specimen_theme_inverted_v1';
const STORAGE_EDITS_KEY = 'graft_saved_edits_v1';

const EFFECTS_POOL: Exclude<EffectId, 'none'>[] = [
  'lift',
  'glass',
  'shimmer',
  'glow',
  'tilt',
  'grain',
  'pulse',
  'duotone',
];

const FORMAT_OPTIONS: Array<{ id: CodeFormat; label: string }> = [
  { id: 'tailwind', label: 'Tailwind CSS' },
  { id: 'vanilla', label: 'Vanilla CSS' },
  { id: 'html', label: 'HTML' },
  { id: 'react', label: 'React' },
  { id: 'vue', label: 'Vue' },
  { id: 'svelte', label: 'Svelte' },
];

const HERO_STRIP = [
  { id: 'tactile-button', label: 'Button', sub: 'Hover to edit', mark: '→', anim: 'tile-mark-arrow' },
  { id: 'metric-stat', label: 'Metric', sub: 'Tabular SVG', mark: '0.0', anim: 'tile-mark-pop' },
  { id: 'segmented-tabs', label: 'Tabs', sub: 'Interactive', mark: '≡', anim: 'tile-mark-tabs' },
  { id: 'radial-gauge', label: 'Gauge', sub: 'SVG Meter', mark: '82%', anim: 'tile-mark-gauge' },
  { id: 'keycap-combo', label: 'Keycap', sub: 'Niche UI', mark: '⌘C', anim: 'tile-mark-key' },
  { id: 'ticket-stub', label: 'Ticket', sub: 'Print Craft', mark: '№18', anim: 'tile-mark-tilt' },
];

interface PersistedEdits {
  states: Record<string, CustomizerState>;
  manualCode: Record<string, string>;
}

function loadInitialTheme(): ThemeId {
  try {
    const stored = localStorage.getItem(STORAGE_THEME_KEY) as ThemeId | null;
    if (stored && stored in THEME_MAP) return stored;
  } catch {
    // Ignore storage failures
  }
  return 'paper';
}

function loadInitialInvert(): boolean {
  try {
    return localStorage.getItem(STORAGE_INVERT_KEY) === '1';
  } catch {
    return false;
  }
}

function themeColorPatch(theme: ThemeDefinition): Partial<CustomizerState> {
  const t = theme.tokens;
  return {
    bgColor: t.bgSurface,
    gradientStart: theme.isDark ? '#151922' : '#faf7f2',
    gradientEnd: theme.isDark ? '#1e2638' : '#e6dfd3',
    textColor: t.inkPrimary,
    mutedColor: t.inkMuted,
    borderColor: theme.isDark ? '#303644' : '#d2cabd',
    accentColor: t.accent,
    accentInk: t.accentInk,
    svgColor: t.accent,
  };
}

function loadPersistedEdits(): PersistedEdits {
  try {
    const raw = localStorage.getItem(STORAGE_EDITS_KEY);
    if (!raw) return { states: {}, manualCode: {} };
    const parsed = JSON.parse(raw) as Partial<PersistedEdits>;
    return {
      states: parsed.states && typeof parsed.states === 'object' ? parsed.states : {},
      manualCode:
        parsed.manualCode && typeof parsed.manualCode === 'object' ? parsed.manualCode : {},
    };
  } catch {
    return { states: {}, manualCode: {} };
  }
}

function normalizeStateEffects(state: CustomizerState): CustomizerState {
  const active = getActiveEffects(state);
  return {
    ...state,
    freeDrawItems: sanitizeFreeDrawItems(state.freeDrawItems),
    effects: active,
    effect: active[0] ?? 'none',
  };
}

function SectionHeading({
  number,
  title,
  emphasis,
  description,
}: {
  number: string;
  title: string;
  emphasis: string;
  description: string;
}) {
  return (
    <ScrollReveal className="mb-10 max-w-[660px]">
      <div
        className="flex items-center gap-3 text-xs font-code tabular-nums"
        style={{ color: 'var(--accent)' }}
      >
        <span>{number}</span>
        <span
          className="craft-rule-draw h-px w-10"
          style={{ backgroundColor: 'var(--accent)', opacity: 0.7 }}
          aria-hidden="true"
        />
      </div>
      <h2
        className="font-display mt-3 text-3xl font-medium tracking-tight sm:text-4xl"
        style={{ color: 'var(--ink-primary)', textWrap: 'balance' }}
      >
        {title}{' '}
        <em className="italic" style={{ color: 'var(--accent)' }}>
          {emphasis}
        </em>
      </h2>
      <p
        className="mt-3 text-sm leading-relaxed sm:text-base"
        style={{ color: 'var(--ink-secondary)' }}
      >
        {description}
      </p>
    </ScrollReveal>
  );
}

export default function App() {
  const [view, setView] = useState<'home' | 'editor'>('home');
  const [themeId, setThemeId] = useState<ThemeId>(loadInitialTheme);
  const [themeInverted, setThemeInverted] = useState<boolean>(loadInitialInvert);
  const [activeId, setActiveId] = useState<string>('magnetic-card');
  const [format, setFormat] = useState<CodeFormat>('tailwind');
  const [siteKitOpen, setSiteKitOpen] = useState(false);
  const [copiedHeroToken, setCopiedHeroToken] = useState(false);
  const [copiedThemeId, setCopiedThemeId] = useState<string | null>(null);
  const [copiedFwCode, setCopiedFwCode] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [justSavedId, setJustSavedId] = useState<string | null>(null);
  const [savedEdits, setSavedEdits] = useState<PersistedEdits>(loadPersistedEdits);

  const toastSeq = useRef(1);
  const pendingScrollId = useRef<string | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [tabPill, setTabPill] = useState({ left: 0, width: 0, ready: false });

  const pushToast = useCallback((message: string) => {
    toastSeq.current += 1;
    setToast({ id: toastSeq.current, message });
  }, []);

  const activeTheme = useMemo(
    () => withThemeInversion(THEME_MAP[themeId], themeInverted),
    [themeId, themeInverted]
  );
  const activeComp = COMPONENT_MAP[activeId] ?? SPECIMEN_COMPONENTS[0];

  const getEffectiveState = useCallback(
    (id: string): CustomizerState => {
      const comp = COMPONENT_MAP[id] ?? SPECIMEN_COMPONENTS[0];
      const saved = savedEdits.states[id];
      if (saved) {
        return normalizeStateEffects({
          ...buildDefaultState(comp, activeTheme),
          ...saved,
        });
      }
      return normalizeStateEffects(buildDefaultState(comp, activeTheme));
    },
    [savedEdits.states, activeTheme]
  );

  const [customizer, setCustomizer] = useState<CustomizerState>(() =>
    getEffectiveState('magnetic-card')
  );
  const [manualCode, setManualCode] = useState<string | null>(
    () => savedEdits.manualCode['magnetic-card'] ?? null
  );

  // Sync theme to document root & localStorage
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', themeId);
    if (themeInverted) {
      // applyThemeTokensToElement uses direct CSS variable writes so the
      // stylesheet tokens are cleanly replaced by the inverted palette.
      applyThemeTokensToElement(root, activeTheme.tokens);
    } else {
      clearInlineThemeTokens(root);
    }
    if (activeTheme.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, themeId);
      localStorage.setItem(STORAGE_INVERT_KEY, themeInverted ? '1' : '0');
    } catch {
      // Ignore storage write errors
    }
  }, [themeId, themeInverted, activeTheme]);

  // Persist saved element edits to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_EDITS_KEY, JSON.stringify(savedEdits));
    } catch {
      // Ignore storage write errors
    }
  }, [savedEdits]);

  // Measure gliding active indicator for framework tabs
  useEffect(() => {
    const idx = FORMAT_OPTIONS.findIndex((o) => o.id === format);
    const el = tabRefs.current[idx];
    if (!el) return;
    setTabPill({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
  }, [format, view]);

  // Scroll back smoothly & highlight element after returning from Save & Return
  useEffect(() => {
    if (view !== 'home' || !pendingScrollId.current) return;
    const targetId = pendingScrollId.current;
    pendingScrollId.current = null;
    const timer = window.setTimeout(() => {
      const node = document.querySelector(`[data-element-id="${targetId}"]`);
      if (node) {
        node.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      setJustSavedId(targetId);
      window.setTimeout(() => {
        setJustSavedId((curr) => (curr === targetId ? null : curr));
      }, 1700);
    }, 80);
    return () => window.clearTimeout(timer);
  }, [view]);

  // Precompute live code for every component (including saved edits & stacked effects!)
  const codeById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const comp of SPECIMEN_COMPONENTS) {
      if (savedEdits.manualCode[comp.id]) {
        map[comp.id] = savedEdits.manualCode[comp.id];
      } else {
        map[comp.id] = generateCode(comp, getEffectiveState(comp.id), format);
      }
    }
    return map;
  }, [savedEdits.manualCode, getEffectiveState, format]);

  const editorGeneratedCode = useMemo(
    () => generateCode(activeComp, customizer, format),
    [activeComp, customizer, format]
  );

  const editorCode = manualCode !== null ? manualCode : editorGeneratedCode;

  const editorPreviewDoc = useMemo(() => {
    if (manualCode !== null) {
      return buildRawPreviewDocument(manualCode, activeTheme, 'grid');
    }
    return buildPreviewDocument(activeComp, customizer, activeTheme, 'grid');
  }, [manualCode, activeComp, customizer, activeTheme]);

  const handleOpenEditor = (id: string) => {
    const comp = COMPONENT_MAP[id];
    if (!comp) return;
    setActiveId(id);
    setCustomizer(getEffectiveState(id));
    setManualCode(savedEdits.manualCode[id] ?? null);
    setView('editor');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSaveAndReturn = () => {
    const normalized = normalizeStateEffects(customizer);
    setSavedEdits((prev) => {
      const nextStates = { ...prev.states, [activeComp.id]: normalized };
      const nextManual = { ...prev.manualCode };
      if (manualCode !== null) {
        nextManual[activeComp.id] = manualCode;
      } else {
        delete nextManual[activeComp.id];
      }
      return { states: nextStates, manualCode: nextManual };
    });
    pendingScrollId.current = activeComp.id;
    setView('home');
    pushToast(formatCopyToast('Saved live on page', activeComp.name));
  };

  const handleResetElement = (id: string) => {
    const comp = COMPONENT_MAP[id];
    setSavedEdits((prev) => {
      const nextStates = { ...prev.states };
      const nextManual = { ...prev.manualCode };
      delete nextStates[id];
      delete nextManual[id];
      return { states: nextStates, manualCode: nextManual };
    });
    if (comp) {
      pushToast(formatCopyToast('Reset to default', comp.name));
    }
  };

  const handleResetAllEdits = () => {
    setSavedEdits({ states: {}, manualCode: {} });
    pushToast('Restored all elements to defaults');
  };

  const handleThemeChange = (nextId: ThemeId) => {
    const nextTheme = withThemeInversion(THEME_MAP[nextId], themeInverted);
    setThemeId(nextId);
    setCustomizer((prev) => ({
      ...prev,
      ...themeColorPatch(nextTheme),
    }));
  };

  const handleToggleInvert = (event?: ReactMouseEvent<HTMLButtonElement>) => {
    const nextInverted = !themeInverted;
    const nextTheme = withThemeInversion(THEME_MAP[themeId], nextInverted);
    animateInvertReveal(event?.currentTarget, () => {
      setThemeInverted(nextInverted);
      setCustomizer((prev) => ({
        ...prev,
        ...themeColorPatch(nextTheme),
      }));
    });
  };

  const handleToggleDark = () => {
    const targetIsDark = !activeTheme.isDark;
    // Pick the base theme whose effective brightness (after inversion) matches
    // the requested light/dark appearance.
    const nextId: ThemeId = targetIsDark !== themeInverted ? 'carbon' : 'paper';
    handleThemeChange(nextId);
  };

  const handleRandomize = () => {
    const sw = PALETTE_SWATCHES[Math.floor(Math.random() * PALETTE_SWATCHES.length)];
    // Randomly stack 2 complementary effects so shuffle showcases stacking immediately
    const shuffled = [...EFFECTS_POOL].sort(() => Math.random() - 0.5);
    const fxStack = shuffled.slice(0, 2);
    const radius = [4, 8, 12, 16, 20][Math.floor(Math.random() * 5)];
    setCustomizer((prev) => ({
      ...prev,
      surfaceMode: Math.random() > 0.4 ? 'linear' : 'solid',
      bgColor: sw.bgColor,
      gradientStart: sw.gradientStart,
      gradientEnd: sw.gradientEnd,
      gradientAngle: [120, 135, 160][Math.floor(Math.random() * 3)],
      textColor: sw.textColor,
      mutedColor: sw.mutedColor,
      borderColor: sw.borderColor,
      accentColor: sw.accentColor,
      accentInk: sw.accentInk,
      svgColor: sw.accentColor,
      effect: fxStack[0],
      effects: fxStack,
      borderRadius: radius,
    }));
    setManualCode(null);
  };

  const handleCopyHeroTheme = async () => {
    const css = getSiteKitCode('theme-css', activeTheme).code;
    await copyTextSafely(css);
    setCopiedHeroToken(true);
    pushToast(formatCopyToast('Copied theme CSS', `${activeTheme.id}.css`));
    setTimeout(() => setCopiedHeroToken(false), 2200);
  };

  const handleCopyThemeCss = async (id: ThemeId) => {
    const theme = withThemeInversion(THEME_MAP[id], themeInverted);
    const css = getSiteKitCode('theme-css', theme).code;
    await copyTextSafely(css);
    setCopiedThemeId(id);
    pushToast(
      formatCopyToast(
        'Copied theme CSS',
        `${theme.name}${theme.inverted ? ' · Inverted' : ''}`
      )
    );
    setTimeout(() => setCopiedThemeId(null), 2200);
  };

  const frameworkDemoComp = COMPONENT_MAP['tactile-button'];
  const frameworkDemoCode = codeById[frameworkDemoComp.id] ?? '';

  const handleCopyFrameworkCode = async () => {
    await copyTextSafely(frameworkDemoCode);
    setCopiedFwCode(true);
    pushToast(
      formatCopyToast(
        'Copied snippet',
        FORMAT_OPTIONS.find((o) => o.id === format)?.label
      )
    );
    setTimeout(() => setCopiedFwCode(false), 2200);
  };

  const editedIds = useMemo(() => {
    const set = new Set<string>([
      ...Object.keys(savedEdits.states),
      ...Object.keys(savedEdits.manualCode),
    ]);
    return set;
  }, [savedEdits.states, savedEdits.manualCode]);

  const activeFormatLabel = FORMAT_OPTIONS.find((o) => o.id === format)?.label ?? format;

  // Renders any element seamlessly directly inside the page with hover-to-edit/copy
  const renderPiece = (id: string, className = '', delay = 0) => {
    const comp = COMPONENT_MAP[id];
    if (!comp) return null;
    const state = getEffectiveState(id);
    const savedRaw = savedEdits.manualCode[id];
    const isEdited = editedIds.has(id);

    return (
      <ScrollReveal key={id} delay={delay} className={className}>
        <CopyableFrame
          component={comp}
          codeToCopy={codeById[id] ?? ''}
          isEdited={isEdited}
          isJustSaved={justSavedId === id}
          onEdit={handleOpenEditor}
          onReset={handleResetElement}
          onCopied={(name) => pushToast(formatCopyToast(`Copied ${name}`, activeFormatLabel))}
        >
          {savedRaw ? (
            <div
              className="overflow-hidden border"
              style={{
                borderColor: 'var(--border-strong)',
                borderRadius: 'var(--radius-panel)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <iframe
                title={`${comp.name} saved custom code`}
                sandbox="allow-scripts"
                srcDoc={buildRawPreviewDocument(savedRaw, activeTheme, 'surface')}
                className="h-[260px] w-full border-0"
              />
            </div>
          ) : (
            <LiveShowcaseComponent
              component={comp}
              state={state}
              onEdit={handleOpenEditor}
              onSvgPositionChange={(patch) => {
                setSavedEdits((prev) => ({
                  ...prev,
                  states: {
                    ...prev.states,
                    [id]: normalizeStateEffects({ ...state, ...patch }),
                  },
                }));
              }}
            />
          )}
        </CopyableFrame>
      </ScrollReveal>
    );
  };

  // Dedicated Editor screen
  if (view === 'editor') {
    return (
      <>
        <EditorView
          component={activeComp}
          theme={activeTheme}
          format={format}
          customizer={customizer}
          code={editorCode}
          previewDoc={editorPreviewDoc}
          isManuallyEdited={manualCode !== null}
          isSavedOnPage={editedIds.has(activeComp.id)}
          isInverted={themeInverted}
          onToggleInvert={handleToggleInvert}
          onBack={() => {
            setView('home');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onSaveAndReturn={handleSaveAndReturn}
          onSelectComponent={(id) => {
            const comp = COMPONENT_MAP[id];
            if (!comp) return;
            setActiveId(id);
            setCustomizer(getEffectiveState(id));
            setManualCode(savedEdits.manualCode[id] ?? null);
          }}
          onFormatChange={(nextFormat) => {
            setFormat(nextFormat);
            setManualCode(null);
          }}
          onCustomizerChange={(patch) => {
            setCustomizer((prev) => ({ ...prev, ...patch }));
            setManualCode(null);
          }}
          onCodeChange={(nextCode) => setManualCode(nextCode)}
          onResetCode={() => setManualCode(null)}
          onResetCustomizer={() => {
            setCustomizer(buildDefaultState(activeComp, activeTheme));
            setManualCode(null);
          }}
          onRandomize={handleRandomize}
        />
        <SiteKitModal
          open={siteKitOpen}
          theme={activeTheme}
          onClose={() => setSiteKitOpen(false)}
        />
        <CopyToast notice={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <div id="top" className="paper-grain min-h-screen" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      <TopBar
        isDark={activeTheme.isDark}
        isInverted={themeInverted}
        onToggleDark={handleToggleDark}
        onToggleInvert={handleToggleInvert}
        onOpenEditor={() => handleOpenEditor(activeId)}
        onOpenSiteKit={() => setSiteKitOpen(true)}
      />

      <main className="relative z-10 mx-auto max-w-[1140px] px-5 sm:px-8">
        {/* === TEGAKI-INSPIRED CENTERED PAPER HERO === */}
        <section className="mx-auto flex max-w-[920px] flex-col items-center pb-14 pt-14 text-center sm:pb-20 sm:pt-20">
          <p className="hero-fade-1 text-xs tracking-wide" style={{ color: 'var(--ink-muted)' }}>
            <span className="font-medium" style={{ color: 'var(--accent)' }}>接木</span>{' '}
            <em className="font-display italic text-sm" style={{ color: 'var(--ink-primary)' }}>
              graft
            </em>
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="tracking-wider">A LIVING, EDITABLE COMPONENT WEBSITE</span>
          </p>

          <div key={replayKey} className="relative mt-6">
            <h1
              className="font-script font-normal tracking-normal select-text"
              style={{
                fontSize: 'clamp(3.1rem, 7.6vw, 5.9rem)',
                lineHeight: 1.05,
                color: 'var(--ink-primary)',
              }}
            >
              <span className="hero-ink-line-1 block">Every component,</span>
              <span className="hero-ink-line-2 block">
                ready to{' '}
                <span className="relative inline-block" style={{ color: 'var(--accent)' }}>
                  copy.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 156 18"
                    className="pointer-events-none absolute -bottom-3 sm:-bottom-2.5 left-0 w-full h-3 sm:h-3.5 overflow-visible"
                    fill="none"
                  >
                    <path
                      d="M 3 11 C 42 15, 102 6, 152 10"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      className="hero-pen-underline"
                    />
                  </svg>
                </span>
              </span>
            </h1>

            <button
              type="button"
              onClick={() => setReplayKey((k) => k + 1)}
              aria-label="Replay headline reveal"
              className="tactile-press group/replay mt-2 inline-flex items-center gap-1.5 text-xs transition-opacity hover:opacity-100 opacity-65 cursor-pointer sm:absolute sm:-right-16 sm:bottom-2"
              style={{ color: 'var(--ink-muted)' }}
            >
              <RotateCcw
                key={replayKey}
                size={12}
                className={
                  replayKey > 0
                    ? 'spin-replay'
                    : 'transition-transform duration-300 group-hover/replay:-rotate-45'
                }
              />
              <span>Replay</span>
            </button>
          </div>

          <p
            className="hero-fade-2 mx-auto mt-7 max-w-[58ch] text-base leading-relaxed sm:text-[17px]"
            style={{ color: 'var(--ink-secondary)' }}
          >
            This entire website introduces itself using the very components you can take.
            Hover over <strong style={{ color: 'var(--ink-primary)' }}>any piece below</strong> to edit its look, stack multiple effects, or tweak live code—save your changes right back onto the page, and copy clean source anytime.
          </p>

          <div className="hero-fade-3 mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#essentials"
              className="tactile-press group/cta inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium hover:opacity-92 whitespace-nowrap shadow-sm"
              style={{
                backgroundColor: 'var(--ink-primary)',
                color: 'var(--bg-canvas)',
              }}
            >
              <span>Hover &amp; explore</span>
              <ArrowRight size={15} className="transition-transform duration-200 group-hover/cta:translate-x-1" />
            </a>
            <button
              type="button"
              onClick={() => handleOpenEditor(activeId)}
              className="tactile-press inline-flex items-center rounded-full border px-6 py-3 text-sm font-medium hover:border-[var(--accent)] whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--ink-primary)',
              }}
            >
              Open the Editor
            </button>
            <button
              type="button"
              onClick={handleCopyHeroTheme}
              aria-label="Copy current site theme CSS variables"
              className="tactile-press inline-flex items-center gap-3 rounded-full border border-dashed px-4 py-2.5 font-code text-xs whitespace-nowrap cursor-pointer hover:border-[var(--accent)]"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bg-surface) 76%, transparent)',
                borderColor: copiedHeroToken ? 'var(--accent)' : 'var(--border-strong)',
                color: 'var(--ink-primary)',
              }}
            >
              <span style={{ color: 'var(--accent)' }}>$</span>
              <span>theme: {activeTheme.id}.css</span>
              <span
                className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-colors duration-200"
                style={{
                  backgroundColor: copiedHeroToken ? 'var(--accent)' : 'var(--bg-inset)',
                  color: copiedHeroToken ? 'var(--accent-ink)' : 'var(--ink-secondary)',
                }}
              >
                {copiedHeroToken ? 'COPIED' : 'COPY'}
              </span>
            </button>
          </div>

          <div className="mt-14 grid w-full max-w-[1040px] grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {HERO_STRIP.map((tile, i) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => handleOpenEditor(tile.id)}
                className="group/tile hero-tile-in tactile-press flex flex-col items-center justify-between border px-3 py-5 text-center hover:-translate-y-1 hover:border-[var(--border-strong)] hover:shadow-md cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  borderRadius: 'var(--radius-panel)',
                  ['--tile-delay' as string]: `${900 + i * 55}ms`,
                }}
              >
                <span
                  className={`tile-mark ${tile.anim} font-display text-2xl font-medium tabular-nums group-hover/tile:text-[var(--accent)]`}
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {tile.mark}
                </span>
                <div className="mt-4">
                  <div className="text-xs font-medium" style={{ color: 'var(--ink-primary)' }}>
                    {tile.label}
                  </div>
                  <div className="mt-0.5 text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                    {tile.sub}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* === 01: MEET GRAFT (SEAMLESS LIVE ELEMENTS) === */}
        <section
          id="essentials"
          className="scroll-mt-20 border-t py-16 sm:py-20"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
            <div className="max-w-[540px]">
              <div className="flex items-center gap-3 text-xs font-code tabular-nums" style={{ color: 'var(--accent)' }}>
                <span>01</span>
                <span className="h-px w-10" style={{ backgroundColor: 'var(--accent)', opacity: 0.7 }} aria-hidden="true" />
                <span className="font-sans text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  No boxes, no mockups — hover any piece directly
                </span>
              </div>
              <h2 className="font-display mt-3 text-3xl font-medium tracking-tight sm:text-4xl" style={{ color: 'var(--ink-primary)' }}>
                This page <em className="italic" style={{ color: 'var(--accent)' }}>is</em> the kit
              </h2>
            </div>
            {renderPiece('breadcrumb-trail', 'shrink-0', 40)}
          </div>

          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.25fr_auto_1fr]">
            {renderPiece('command-search', '', 0)}
            {renderPiece('tactile-button', 'justify-self-start lg:justify-self-center', 60)}
            {renderPiece('metric-stat', '', 120)}
          </div>
        </section>

        {/* === 02: HOW IT WORKS === */}
        <section
          className="border-t py-16 sm:py-20"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <SectionHeading
            number="02"
            title="Hover, reshape,"
            emphasis="save live"
            description="Every piece below explains Graft’s own workflow. Move your cursor over the timeline or drag the comparison slider—then click Edit to change colors, stack effects, or tweak code, and return to watch it run right here."
          />
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1fr_1.2fr]">
            {renderPiece('step-timeline', '', 0)}
            {renderPiece('split-compare', '', 80)}
          </div>
        </section>

        {/* === 03: MANIFESTO & ANSWERS === */}
        <section
          className="border-t py-16 sm:py-20"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="mb-14">
            {renderPiece('editorial-quote', 'mx-auto', 0)}
          </div>

          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1.25fr_1fr]">
            <div className="space-y-8">
              {renderPiece('accordion-faq', '', 40)}
              {renderPiece('toast-notice', '', 100)}
            </div>
            <div className="space-y-8">
              {renderPiece('segmented-tabs', '', 60)}
              {renderPiece('pricing-tier', '', 120)}
            </div>
          </div>
        </section>

        {/* === 04: STACKABLE EFFECTS & NICHE CRAFT === */}
        <section
          className="border-t py-16 sm:py-20"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <SectionHeading
            number="04"
            title="Stack effects,"
            emphasis="keep the craft"
            description="Unlike single-effect presets, Graft lets you layer tilt, shimmer, film grain, glass blur, glow, pulse, and hover lift simultaneously—with clean combined CSS & JS generated automatically."
          />

          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1.15fr_1fr]">
            {renderPiece('magnetic-card', '', 0)}
            {renderPiece('ticket-stub', '', 70)}
          </div>

          <div className="mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-[1fr_1fr]">
            {renderPiece('radial-gauge', '', 40)}
            <div className="space-y-8">
              {renderPiece('keycap-combo', '', 90)}
              {renderPiece('empty-state', '', 130)}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-2">
            {renderPiece('grain-banner', '', 40)}
            {renderPiece('bento-spotlight', '', 100)}
          </div>
        </section>

        {/* === 05: EVERY FRAMEWORK === */}
        <section
          id="frameworks"
          className="scroll-mt-20 border-t py-16 sm:py-20"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <SectionHeading
            number="05"
            title="Every"
            emphasis="framework"
            description="Choose your stack once below. Every hover Copy button across this page instantly exports your latest customized markup and stacked effects in that exact format."
          />

          <div
            className="relative inline-flex max-w-full flex-wrap items-center gap-1 overflow-x-auto border p-1"
            role="tablist"
            aria-label="Active copy format"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
              borderRadius: 'var(--radius-panel)',
            }}
          >
            {tabPill.ready && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 hidden sm:block"
                style={{
                  left: tabPill.left,
                  width: tabPill.width,
                  backgroundColor: 'var(--ink-primary)',
                  borderRadius: 'var(--radius-control)',
                  transition: 'left 300ms var(--ease-spring-craft), width 300ms var(--ease-spring-craft)',
                }}
              />
            )}
            {FORMAT_OPTIONS.map((opt, idx) => {
              const active = format === opt.id;
              return (
                <button
                  key={opt.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFormat(opt.id)}
                  className="tactile-press relative z-10 px-4 py-2 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active && !tabPill.ready ? 'var(--ink-primary)' : 'transparent',
                    color: active ? 'var(--bg-canvas)' : 'var(--ink-secondary)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <ScrollReveal className="mt-5">
            <div
              className="overflow-hidden border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                borderRadius: 'var(--radius-panel)',
              }}
            >
              <div
                className="flex items-center justify-between border-b px-5 py-3"
                style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}
              >
                <span className="font-code text-xs" style={{ color: 'var(--ink-secondary)' }}>
                  tactile-button · {format}
                  {editedIds.has('tactile-button') ? ' · customized' : ''}
                </span>
                <button
                  type="button"
                  onClick={handleCopyFrameworkCode}
                  className="tactile-press inline-flex items-center justify-center px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: copiedFwCode ? 'var(--ink-primary)' : 'var(--accent)',
                    color: copiedFwCode ? 'var(--bg-canvas)' : 'var(--accent-ink)',
                    borderRadius: '6px',
                  }}
                >
                  <span className="copy-morph" data-copied={copiedFwCode ? 'true' : 'false'}>
                    <span className="copy-morph-layer copy-morph-idle">
                      <Copy size={13} />
                      <span>Copy snippet</span>
                    </span>
                    <span className="copy-morph-layer copy-morph-done">
                      <Check size={13} strokeWidth={2.5} />
                      <span>Copied</span>
                    </span>
                  </span>
                </button>
              </div>
              <pre
                key={`${format}-${editedIds.has('tactile-button') ? 'e' : 'd'}`}
                className="code-swap-in clean-scroll m-0 max-h-[260px] overflow-auto p-5 font-code text-xs leading-relaxed"
                style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--ink-primary)' }}
              >
                <code>{frameworkDemoCode}</code>
              </pre>
            </div>
          </ScrollReveal>
        </section>

        {/* === 06: SIX DEFAULT THEMES === */}
        <section
          id="themes"
          className="scroll-mt-20 border-t py-16 sm:py-20"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <SectionHeading
            number="06"
            title="Default"
            emphasis="themes"
            description="Six balanced color and typography palettes built right in. Switch the whole website immediately—or copy any theme’s CSS variables as your foundation."
          />

          <ScrollReveal className="-mt-4 mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              Each card previews its own palette. Toggle inversion to flip every theme between light and dark tones.
            </p>
            <button
              type="button"
              onClick={handleToggleInvert}
              aria-pressed={themeInverted}
              aria-label={themeInverted ? 'Disable inverted theme colors' : 'Invert theme colors'}
              className="tactile-press inline-flex items-center gap-2 border px-3.5 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
              style={{
                backgroundColor: themeInverted ? 'var(--accent)' : 'var(--bg-surface)',
                borderColor: themeInverted ? 'var(--accent)' : 'var(--border-strong)',
                color: themeInverted ? 'var(--accent-ink)' : 'var(--ink-primary)',
                borderRadius: 'var(--radius-control)',
              }}
            >
              <InvertIcon size={14} active={themeInverted} />
              <span>{themeInverted ? 'Inverted colors on' : 'Invert colors'}</span>
            </button>
          </ScrollReveal>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {THEMES.map((t, i) => {
              const active = t.id === themeId;
              const isCopied = copiedThemeId === t.id;
              const previewTokens = themeInverted ? invertThemeTokens(t.tokens) : t.tokens;
              const previewIsDark = themeInverted ? !t.isDark : t.isDark;
              return (
                <ScrollReveal key={t.id} delay={(i % 3) * 65} className="flex flex-col">
                  <article
                    className="group/theme flex flex-1 flex-col border overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                    style={{
                      backgroundColor: previewTokens.bgSurface,
                      borderColor: active ? previewTokens.accent : previewTokens.borderHairline,
                      borderRadius: 'var(--radius-panel)',
                    }}
                  >
                    <div
                      className="grid h-14 grid-cols-4 border-b overflow-hidden"
                      style={{ borderColor: previewTokens.borderHairline }}
                    >
                      <div className="transition-transform duration-300 group-hover/theme:scale-[1.03]" style={{ backgroundColor: previewTokens.bgCanvas }} />
                      <div className="transition-transform duration-300 delay-75 group-hover/theme:scale-[1.03]" style={{ backgroundColor: previewTokens.bgSubtle }} />
                      <div className="transition-transform duration-300 delay-100 group-hover/theme:scale-[1.03]" style={{ backgroundColor: previewTokens.inkPrimary }} />
                      <div className="transition-transform duration-300 delay-150 group-hover/theme:scale-[1.03]" style={{ backgroundColor: previewTokens.accent }} />
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-lg font-medium" style={{ color: previewTokens.inkPrimary }}>
                          {t.name}
                        </h3>
                        <span className="text-xs whitespace-nowrap" style={{ color: previewTokens.inkMuted }}>
                          {previewIsDark ? 'Dark' : 'Light'}
                          {themeInverted ? ' · Inverted' : ''}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed" style={{ color: previewTokens.inkSecondary }}>
                        {t.mood}
                      </p>
                      <p className="mt-2.5 text-[11px]" style={{ color: previewTokens.inkMuted }}>
                        {t.displayFontLabel} + {t.bodyFontLabel}
                      </p>
                      <div className="mt-4 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleThemeChange(t.id)}
                          className="tactile-press flex-1 py-2 text-xs font-semibold cursor-pointer"
                          style={{
                            backgroundColor: active ? previewTokens.accent : previewTokens.bgSubtle,
                            color: active ? previewTokens.accentInk : previewTokens.inkPrimary,
                            borderRadius: 'var(--radius-control)',
                          }}
                        >
                          {active ? 'Active' : 'Apply'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyThemeCss(t.id)}
                          className="tactile-press inline-flex items-center justify-center border px-3 py-2 text-xs font-medium cursor-pointer"
                          style={{
                            borderColor: previewTokens.borderHairline,
                            color: previewTokens.inkPrimary,
                            backgroundColor: previewTokens.bgCanvas,
                            borderRadius: 'var(--radius-control)',
                          }}
                        >
                          <span className="copy-morph" data-copied={isCopied ? 'true' : 'false'}>
                            <span className="copy-morph-layer copy-morph-idle">
                              <Copy size={12} />
                              <span>Copy CSS</span>
                            </span>
                            <span className="copy-morph-layer copy-morph-done">
                              <Check size={12} strokeWidth={2.5} />
                              <span>Copied</span>
                            </span>
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>

          <ScrollReveal className="mt-16 flex flex-wrap items-center justify-center gap-3 text-center">
            <button
              type="button"
              onClick={() => handleOpenEditor(activeId)}
              className="tactile-press group/cta inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium cursor-pointer hover:opacity-92 shadow-sm"
              style={{
                backgroundColor: 'var(--ink-primary)',
                color: 'var(--bg-canvas)',
              }}
            >
              <span>Open the Editor</span>
              <ArrowRight size={15} className="transition-transform duration-200 group-hover/cta:translate-x-1" />
            </button>
            <button
              type="button"
              onClick={() => setSiteKitOpen(true)}
              className="tactile-press inline-flex items-center rounded-full border px-6 py-3 text-sm font-medium cursor-pointer hover:border-[var(--accent)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--ink-primary)',
              }}
            >
              Copy This Site’s Layout &amp; CSS
            </button>
          </ScrollReveal>
        </section>
      </main>

      <footer
        className="relative z-10 border-t py-10"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div className="mx-auto flex max-w-[1140px] flex-col items-center justify-between gap-4 px-6 text-xs sm:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-2.5" style={{ color: 'var(--ink-muted)' }}>
            <span className="inline-flex items-center gap-2">
              <GraftMark size={18} variant="ink" />
              <span
                className="font-display text-sm font-medium tracking-[-0.02em]"
                style={{ color: 'var(--ink-primary)' }}
              >
                Graft
              </span>
            </span>
            <span>·</span>
            <span>18 copyable components · 6 themes · stackable effects</span>
            {editedIds.size > 0 && (
              <>
                <span>·</span>
                <button
                  type="button"
                  onClick={handleResetAllEdits}
                  className="font-medium underline underline-offset-4 cursor-pointer"
                  style={{ color: 'var(--accent)' }}
                >
                  Reset all edits ({editedIds.size})
                </button>
              </>
            )}
          </div>
          <div className="flex items-center gap-6" style={{ color: 'var(--ink-secondary)' }}>
            <a href="#essentials" className="hover:underline underline-offset-4">Showcase</a>
            <a href="#frameworks" className="hover:underline underline-offset-4">Frameworks</a>
            <a href="#themes" className="hover:underline underline-offset-4">Themes</a>
            <button
              type="button"
              onClick={() => setSiteKitOpen(true)}
              className="hover:underline underline-offset-4 cursor-pointer"
            >
              Copy Site
            </button>
          </div>
        </div>
      </footer>

      <SiteKitModal
        open={siteKitOpen}
        theme={activeTheme}
        onClose={() => setSiteKitOpen(false)}
      />

      <CopyToast notice={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
