import {
  CodeFormat,
  CustomizerState,
  FontChoice,
  PaddingScale,
  ShadowDepth,
  SpecimenComponentDef,
  StageBackdrop,
  ThemeDefinition,
} from '../types/specimen';
import { SVG_PRESET_MAP } from '../data/svgs';
import { getActiveEffects } from './effects';
import { buildSvgMarkup } from './svgSanitizer';
import { buildFreeDrawMarkup, sanitizeFreeDrawItems } from './freeDraw';

export function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getFontStack(font: FontChoice): string {
  switch (font) {
    case 'serif':
      return '"Fraunces", Georgia, serif';
    case 'display':
      return '"Bricolage Grotesque", "DM Sans", sans-serif';
    case 'mono':
      return '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
    case 'sans':
    default:
      return '"DM Sans", system-ui, -apple-system, sans-serif';
  }
}

export function clampSvgPercent(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(100, value));
}

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function appendInsideRoot(html: string, extra: string): string {
  if (!extra) return html;
  return html.replace(/<\/([a-zA-Z0-9]+)>\s*$/, (_match, tag: string) => `  ${extra}\n</${tag}>`);
}

function styleStringToJsx(style: string): string {
  const entries = style
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((declaration) => {
      const colon = declaration.indexOf(':');
      if (colon === -1) return null;
      const rawProp = declaration.slice(0, colon).trim();
      const rawValue = declaration.slice(colon + 1).trim();
      if (!rawProp) return null;
      const prop = rawProp.startsWith('--')
        ? `'${rawProp}'`
        : rawProp.replace(/-([a-z])/g, (_m, ch: string) => ch.toUpperCase());
      return `${prop}: ${JSON.stringify(rawValue)}`;
    })
    .filter(Boolean);
  return `{{ ${entries.join(', ')} }}`;
}

function camelizeSvgAttr(name: string): string {
  if (name === 'class') return 'className';
  if (name === 'for') return 'htmlFor';
  if (name.startsWith('aria-') || name.startsWith('data-')) return name;
  return name.replace(/-([a-z])/g, (_m, ch: string) => ch.toUpperCase());
}

export function getPaddingPx(scale: PaddingScale): { y: number; x: number } {
  switch (scale) {
    case 'compact':
      return { y: 12, x: 16 };
    case 'spacious':
      return { y: 26, x: 30 };
    case 'balanced':
    default:
      return { y: 18, x: 22 };
  }
}

export function getSurfaceBackground(state: CustomizerState): string {
  if (state.surfaceMode === 'linear') {
    return `linear-gradient(${state.gradientAngle}deg, ${state.gradientStart}, ${state.gradientEnd})`;
  }
  if (state.surfaceMode === 'radial') {
    return `radial-gradient(circle at 18% 12%, ${state.gradientStart}, ${state.gradientEnd})`;
  }
  if (state.stylePreset === 'glass') {
    return hexToRgba(state.bgColor, 0.72);
  }
  return state.bgColor;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#ffffff').replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(255, 255, 255, ${alpha})`;
}

export function getBoxShadow(
  depth: ShadowDepth,
  preset: CustomizerState['stylePreset'],
  borderColor: string,
  accentColor: string,
  effectOrEffects: CustomizerState['effect'] | CustomizerState['effects'],
  intensity: number
): string {
  const t = Math.max(0.15, Math.min(1, intensity / 100));
  const shadows: string[] = [];
  const hasGlow = Array.isArray(effectOrEffects)
    ? effectOrEffects.includes('glow')
    : effectOrEffects === 'glow';

  if (preset === 'brutalist' || depth === 'hard') {
    shadows.push(`4px 4px 0 0 ${borderColor}`);
  } else if (depth === 'hairline') {
    shadows.push('0 1px 2px rgba(15, 23, 42, 0.05)');
  } else if (depth === 'soft') {
    shadows.push('0 12px 30px -12px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.05)');
  }

  if (hasGlow) {
    shadows.push(`0 0 0 ${Math.round(2 + t * 2)}px ${hexToRgba(accentColor, 0.2 * t)}`);
    shadows.push(`0 10px ${Math.round(22 + t * 24)}px -6px ${hexToRgba(accentColor, 0.34 * t)}`);
  }

  return shadows.length > 0 ? shadows.join(', ') : 'none';
}

function getSvgHtml(state: CustomizerState, className = 'sp-icon'): string {
  if (state.svgPosition === 'hidden' || state.svgPreset === 'none') return '';
  const preset = SVG_PRESET_MAP[state.svgPreset];
  return buildSvgMarkup({
    preset: state.svgPreset,
    body: preset ? preset.body : '',
    size: state.svgSize,
    strokeWidth: state.svgStrokeWidth,
    color: state.svgColor,
    customSvg: state.customSvg,
    className,
  });
}

function buildEffectCss(className: string, state: CustomizerState): string {
  const active = getActiveEffects(state);
  const t = Math.max(0.15, Math.min(1, state.effectIntensity / 100));
  const baseDecls: string[] = [];
  const transitions: string[] = [];
  const extraRules: string[] = [];

  if (state.stylePreset === 'glass' || active.includes('glass')) {
    const blur = Math.round(8 + t * 14);
    baseDecls.push(`backdrop-filter: blur(${blur}px);`);
    baseDecls.push(`-webkit-backdrop-filter: blur(${blur}px);`);
  }
  if (active.includes('lift')) {
    transitions.push('transform 180ms cubic-bezier(0.16, 1, 0.3, 1)', 'box-shadow 180ms ease');
    extraRules.push(`.${className}:hover { transform: translateY(-${Math.round(2 + t * 5)}px); }`);
  }
  if (active.includes('tilt')) {
    baseDecls.push('transform-style: preserve-3d;');
    if (!transitions.some((tr) => tr.startsWith('transform '))) {
      transitions.push('transform 200ms cubic-bezier(0.16, 1, 0.3, 1)');
    }
  }
  if (active.includes('duotone')) {
    baseDecls.push(
      `filter: saturate(${(0.7 + t * 0.45).toFixed(2)}) contrast(${(1.0 + t * 0.12).toFixed(2)});`
    );
  }
  if (active.includes('pulse')) {
    baseDecls.push(`animation: sp-pulse-border ${(3.4 - t * 1.4).toFixed(2)}s ease-in-out infinite;`);
    extraRules.push(`@keyframes sp-pulse-border {
  0%, 100% { border-color: ${state.borderColor}; }
  50% { border-color: ${state.accentColor}; }
}`);
  }
  if (transitions.length > 0) {
    baseDecls.push(`transition: ${transitions.join(', ')};`);
  }

  const parts: string[] = [];
  if (baseDecls.length > 0) {
    parts.push(`.${className} {\n  ${baseDecls.join('\n  ')}\n}`);
  }
  if (active.includes('grain')) {
    const opacity = (0.04 + t * 0.12).toFixed(3);
    parts.push(`.${className}::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 1;
  opacity: ${opacity};
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}`);
  }
  if (active.includes('shimmer')) {
    parts.push(`.${className}::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
  background: linear-gradient(110deg, transparent 30%, rgba(255,255,255,${(0.12 + t * 0.28).toFixed(2)}) 50%, transparent 70%);
  background-size: 220% 100%;
  animation: sp-shimmer ${(4.4 - t * 2).toFixed(2)}s ease-in-out infinite;
}
@keyframes sp-shimmer {
  0% { background-position: 180% 0; }
  100% { background-position: -120% 0; }
}`);
  }
  parts.push(...extraRules);

  return parts.join('\n\n').trim();
}

function buildEffectScript(className: string, state: CustomizerState): string {
  if (!getActiveEffects(state).includes('tilt')) return '';
  const maxDeg = Math.round(4 + (state.effectIntensity / 100) * 10);
  return `const tiltEl = document.querySelector('.${className}');
if (tiltEl) {
  tiltEl.addEventListener('pointermove', (e) => {
    const r = tiltEl.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    tiltEl.style.transform = \`perspective(900px) rotateX(\${(-y * ${maxDeg}).toFixed(2)}deg) rotateY(\${(x * ${maxDeg}).toFixed(2)}deg)\`;
  });
  tiltEl.addEventListener('pointerleave', () => {
    tiltEl.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
  });
}`;
}

interface ComponentParts {
  className: string;
  html: string;
  css: string;
  js: string;
}

function buildComponentParts(
  comp: SpecimenComponentDef,
  state: CustomizerState
): ComponentParts {
  const cls = `sp-${comp.id}`;
  const pad = getPaddingPx(state.paddingScale);
  const bg = getSurfaceBackground(state);
  const font = getFontStack(state.fontFamily);
  const activeEffects = getActiveEffects(state);
  const shadow = getBoxShadow(
    state.shadowDepth,
    state.stylePreset,
    state.borderColor,
    state.accentColor,
    activeEffects,
    state.effectIntensity
  );
  const borderWidth = state.stylePreset === 'brutalist' ? Math.max(2, state.borderWidth) : state.borderWidth;
  const svg = getSvgHtml(state);
  const svgX = clampSvgPercent(state.svgX, 82);
  const svgY = clampSvgPercent(state.svgY, 16);
  const buildFreeSvg = (icon: string) =>
    state.svgPosition === 'free' && icon
      ? `<span class="sp-free-icon" style="left:${svgX}%;top:${svgY}%">${icon}</span>`
      : '';
  const freeSvg = buildFreeSvg(svg);
  const cornerSvg = state.svgPosition === 'corner' && svg ? `<span class="sp-corner-icon">${svg}</span>` : '';
  const leadSvg = state.svgPosition === 'leading' && svg ? svg : '';
  const trailSvg = state.svgPosition === 'trailing' && svg ? svg : '';
  const scale = state.fontScale / 100;
  const ls = `${state.letterSpacing}em`;
  const effectCss = buildEffectCss(cls, state);
  const effectJs = buildEffectScript(cls, state);
  const freeDraw =
    Array.isArray(state.freeDrawItems) && state.freeDrawItems.length > 0
      ? buildFreeDrawMarkup(state.freeDrawItems)
      : '';

  const label = escapeHtml(state.label);
  const title = escapeHtml(state.title);
  const description = escapeHtml(state.description);
  const ctaText = escapeHtml(state.ctaText);
  const secondaryText = escapeHtml(state.secondaryText);
  const metricValue = escapeHtml(state.metricValue);

  const baseSurfaceCss = `
.${cls} {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  font-family: ${font};
  color: ${state.textColor};
  background: ${bg};
  border: ${borderWidth}px solid ${state.borderColor};
  border-radius: ${state.borderRadius}px;
  box-shadow: ${shadow};
  letter-spacing: ${ls};
}
.${cls} *, .${cls} *::before, .${cls} *::after { box-sizing: border-box; }
.sp-corner-icon {
  position: absolute;
  top: ${Math.max(12, pad.y)}px;
  right: ${Math.max(12, pad.x)}px;
  opacity: 0.9;
  pointer-events: none;
}
.sp-free-icon {
  position: absolute;
  left: ${svgX}%;
  top: ${svgY}%;
  transform: translate(-50%, -50%);
  z-index: 3;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 0;
  pointer-events: none;
}
.sp-freedraw {
  position: absolute;
  inset: 0;
  z-index: 30;
  overflow: hidden;
  pointer-events: none;
}
.sp-freedraw svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.sp-fd-text {
  position: absolute;
  transform: translate(-50%, -50%);
  white-space: pre;
  line-height: 1.15;
  font-weight: 600;
  font-family: inherit;
  letter-spacing: normal;
}
.sp-kicker {
  font-size: ${(0.75 * scale).toFixed(3)}rem;
  color: ${state.mutedColor};
  font-weight: 500;
  margin: 0 0 6px;
}
.sp-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 18px;
  border: 0;
  border-radius: ${Math.max(4, state.borderRadius - 2)}px;
  background: ${state.accentColor};
  color: ${state.accentInk};
  font-family: inherit;
  font-size: ${(0.875 * scale).toFixed(3)}rem;
  font-weight: 600;
  cursor: pointer;
  transition: transform 150ms ease, opacity 150ms ease;
}
.sp-btn:hover { opacity: 0.92; }
.sp-btn:active { transform: scale(0.98); }`;

  let html = '';
  let extraCss = '';
  let extraJs = '';

  switch (comp.id) {
    case 'tactile-button': {
      const isSolidAccent = state.surfaceMode === 'solid' && state.stylePreset !== 'outline';
      const btnSvg =
        isSolidAccent && state.svgColor.toLowerCase() === state.accentColor.toLowerCase()
          ? getSvgHtml({ ...state, svgColor: state.accentInk })
          : svg;
      const btnLeadSvg = state.svgPosition === 'leading' && btnSvg ? btnSvg : '';
      const btnTrailSvg = state.svgPosition === 'trailing' && btnSvg ? btnSvg : '';
      const btnFreeSvg = buildFreeSvg(btnSvg);
      html = `<button type="button" class="${cls}" aria-label="${title}">
  ${btnFreeSvg}
  ${btnLeadSvg}
  <span>${ctaText}</span>
  ${btnTrailSvg}
</button>`;
      extraCss = `
.${cls} {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: ${Math.round(pad.y * 0.72)}px ${Math.round(pad.x * 1.1)}px;
  font-size: ${(0.95 * scale).toFixed(3)}rem;
  font-weight: ${state.fontWeight};
  cursor: pointer;
  color: ${state.surfaceMode === 'solid' && state.stylePreset !== 'outline' ? state.accentInk : state.textColor};
  background: ${state.surfaceMode === 'solid' && state.stylePreset !== 'outline' ? state.accentColor : bg};
  border-color: ${state.stylePreset === 'outline' ? state.borderColor : 'transparent'};
}
.${cls}:active { transform: translateY(1px) scale(0.99); }`;
      break;
    }

    case 'metric-stat': {
      html = `<article class="${cls}">
  ${cornerSvg}${freeSvg}
  <p class="sp-kicker">${label}</p>
  <div class="sp-metric">${metricValue}</div>
  <h3 class="sp-title">${title}</h3>
  <p class="sp-desc">${description}</p>
  <svg class="sp-spark" viewBox="0 0 220 44" fill="none" aria-hidden="true">
    <path d="M2 36 L34 30 L68 33 L102 22 L138 25 L172 13 L218 6" stroke="${state.accentColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M2 36 L34 30 L68 33 L102 22 L138 25 L172 13 L218 6 L218 42 L2 42 Z" fill="${hexToRgba(state.accentColor, 0.12)}"/>
  </svg>
  <div class="sp-meta-row">
    <span>${secondaryText}</span>
    <span style="color:${state.accentColor};font-weight:600">${ctaText} →</span>
  </div>
</article>`;
      extraCss = `
.${cls} { width: 100%; max-width: 320px; padding: ${pad.y}px ${pad.x}px; }
.sp-metric { font-size: ${(2.4 * scale).toFixed(3)}rem; font-weight: ${state.fontWeight}; line-height: 1.05; font-variant-numeric: tabular-nums; margin-bottom: 6px; letter-spacing: -0.03em; }
.sp-title { font-size: ${(0.95 * scale).toFixed(3)}rem; font-weight: 600; margin: 0 0 4px; }
.sp-desc { font-size: ${(0.82 * scale).toFixed(3)}rem; color: ${state.mutedColor}; margin: 0 0 14px; line-height: 1.45; }
.sp-spark { width: 100%; height: 42px; display: block; margin-bottom: 12px; }
.sp-meta-row { display: flex; justify-content: space-between; align-items: center; padding-top: 10px; border-top: 1px solid ${state.borderColor}; font-size: ${(0.76 * scale).toFixed(3)}rem; color: ${state.mutedColor}; }`;
      break;
    }

    case 'command-search': {
      html = `<div class="${cls}" role="search">
  ${freeSvg}
  ${leadSvg}
  <input type="search" class="sp-search-input" placeholder="${title}" aria-label="${label}" />
  <button type="button" class="sp-clear-btn" aria-label="Clear search" hidden>Clear</button>
  <kbd class="sp-kbd">${ctaText}</kbd>
</div>`;
      extraCss = `
.${cls} { display: flex; align-items: center; gap: 10px; width: 100%; max-width: 440px; padding: ${Math.max(10, pad.y - 4)}px ${pad.x}px; }
.sp-search-input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: ${state.textColor}; font-family: inherit; font-size: ${(0.92 * scale).toFixed(3)}rem; font-weight: ${state.fontWeight}; }
.sp-search-input::placeholder { color: ${state.mutedColor}; }
.sp-clear-btn { border: 0; background: transparent; color: ${state.mutedColor}; font-size: 0.75rem; cursor: pointer; padding: 2px 6px; }
.sp-clear-btn:hover { color: ${state.textColor}; }
.sp-kbd { font-family: "JetBrains Mono", monospace; font-size: 0.72rem; padding: 3px 7px; border-radius: 5px; border: 1px solid ${state.borderColor}; color: ${state.mutedColor}; background: ${hexToRgba(state.textColor, 0.04)}; white-space: nowrap; }`;
      extraJs = `const input = document.querySelector('.${cls} .sp-search-input');
const clearBtn = document.querySelector('.${cls} .sp-clear-btn');
if (input && clearBtn) {
  input.addEventListener('input', () => { clearBtn.hidden = !input.value.trim(); });
  clearBtn.addEventListener('click', () => { input.value = ''; clearBtn.hidden = true; input.focus(); });
}`;
      break;
    }

    case 'pricing-tier': {
      html = `<section class="${cls}">
  ${cornerSvg}${freeSvg}
  <p class="sp-kicker">${label}</p>
  <h3 class="sp-tier-title">${title}</h3>
  <p class="sp-tier-desc">${description}</p>
  <div class="sp-price-row">
    <span class="sp-price" data-monthly="${metricValue}" data-annual="$38">${metricValue}</span>
    <span class="sp-cadence">${secondaryText}</span>
  </div>
  <div class="sp-billing-switch" role="group" aria-label="Billing cycle">
    <button type="button" class="sp-bill-btn is-active" data-cycle="monthly">Monthly</button>
    <button type="button" class="sp-bill-btn" data-cycle="annual">Annual (save 20%)</button>
  </div>
  <ul class="sp-features">
    <li>Unlimited project exports</li>
    <li>Six framework templates</li>
    <li>Custom CSS token generator</li>
  </ul>
  <button type="button" class="sp-btn" style="width:100%">${ctaText}</button>
</section>`;
      extraCss = `
.${cls} { width: 100%; max-width: 360px; padding: ${pad.y}px ${pad.x}px; }
.sp-tier-title { font-size: ${(1.35 * scale).toFixed(3)}rem; font-weight: ${state.fontWeight}; margin: 0 0 6px; letter-spacing: -0.02em; }
.sp-tier-desc { font-size: ${(0.86 * scale).toFixed(3)}rem; color: ${state.mutedColor}; margin: 0 0 18px; line-height: 1.5; }
.sp-price-row { display: flex; align-items: baseline; gap: 8px; margin-bottom: 14px; }
.sp-price { font-size: ${(2.35 * scale).toFixed(3)}rem; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: -0.03em; }
.sp-cadence { font-size: ${(0.8 * scale).toFixed(3)}rem; color: ${state.mutedColor}; }
.sp-billing-switch { display: inline-flex; gap: 4px; padding: 3px; border-radius: 7px; border: 1px solid ${state.borderColor}; margin-bottom: 16px; }
.sp-bill-btn { border: 0; background: transparent; color: ${state.mutedColor}; padding: 5px 10px; border-radius: 5px; font-size: 0.75rem; font-weight: 500; cursor: pointer; }
.sp-bill-btn.is-active { background: ${state.accentColor}; color: ${state.accentInk}; }
.sp-features { list-style: none; padding: 14px 0 18px; margin: 0; border-top: 1px solid ${state.borderColor}; display: grid; gap: 9px; font-size: ${(0.84 * scale).toFixed(3)}rem; }
.sp-features li::before { content: "✓"; color: ${state.accentColor}; font-weight: 700; margin-right: 8px; }`;
      extraJs = `const priceEl = document.querySelector('.${cls} .sp-price');
document.querySelectorAll('.${cls} .sp-bill-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.${cls} .sp-bill-btn').forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    if (priceEl) {
      priceEl.textContent = btn.dataset.cycle === 'annual' ? priceEl.dataset.annual : priceEl.dataset.monthly;
    }
  });
});`;
      break;
    }

    case 'accordion-faq': {
      html = `<div class="${cls}">
  ${freeSvg}
  <p class="sp-kicker" style="padding:${Math.round(pad.y * 0.7)}px ${pad.x}px 4px">${label}</p>
  <details class="sp-acc-item" open>
    <summary class="sp-acc-head">
      <span class="sp-acc-label">${leadSvg}<span>${title}</span></span>
      <span class="sp-chev" aria-hidden="true"></span>
    </summary>
    <div class="sp-acc-body">${description}</div>
  </details>
  <details class="sp-acc-item">
    <summary class="sp-acc-head">
      <span class="sp-acc-label">${leadSvg}<span>${ctaText}</span></span>
      <span class="sp-chev" aria-hidden="true"></span>
    </summary>
    <div class="sp-acc-body">${secondaryText}</div>
  </details>
</div>`;
      extraCss = `
.${cls} { width: 100%; max-width: 480px; }
.sp-acc-item { border-top: 1px solid ${state.borderColor}; }
.sp-acc-head { list-style: none; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: ${Math.round(pad.y * 0.85)}px ${pad.x}px; cursor: pointer; font-weight: ${state.fontWeight}; font-size: ${(0.92 * scale).toFixed(3)}rem; }
.sp-acc-head::-webkit-details-marker { display: none; }
.sp-acc-label { display: inline-flex; align-items: center; gap: 10px; }
.sp-chev { width: 8px; height: 8px; border-right: 1.75px solid ${state.mutedColor}; border-bottom: 1.75px solid ${state.mutedColor}; transform: rotate(45deg); transition: transform 160ms ease; flex-shrink: 0; margin-top: -3px; }
.sp-acc-item[open] .sp-chev { transform: rotate(-135deg); margin-top: 3px; }
.sp-acc-body { padding: 0 ${pad.x}px ${pad.y}px; font-size: ${(0.86 * scale).toFixed(3)}rem; line-height: 1.55; color: ${state.mutedColor}; }`;
      break;
    }

    case 'toast-notice': {
      html = `<div class="${cls}" role="status" aria-live="polite">
  ${freeSvg}
  ${leadSvg}
  <div class="sp-toast-copy">
    <div class="sp-toast-head">
      <strong>${label}</strong>
      <span class="sp-toast-time">· ${secondaryText}</span>
    </div>
    <p class="sp-toast-title">${title}</p>
    <p class="sp-toast-desc">${description}</p>
  </div>
  <div class="sp-toast-actions">
    <button type="button" class="sp-link-btn">${ctaText}</button>
    <button type="button" class="sp-close-btn" aria-label="Dismiss notification">×</button>
  </div>
</div>`;
      extraCss = `
.${cls} { display: flex; align-items: flex-start; gap: 12px; width: 100%; max-width: 440px; padding: ${Math.max(12, pad.y - 2)}px ${pad.x}px; }
.sp-toast-copy { flex: 1; min-width: 0; }
.sp-toast-head { display: flex; align-items: center; gap: 6px; font-size: ${(0.75 * scale).toFixed(3)}rem; color: ${state.accentColor}; margin-bottom: 2px; }
.sp-toast-time { color: ${state.mutedColor}; }
.sp-toast-title { margin: 0; font-size: ${(0.92 * scale).toFixed(3)}rem; font-weight: ${state.fontWeight}; }
.sp-toast-desc { margin: 2px 0 0; font-size: ${(0.82 * scale).toFixed(3)}rem; color: ${state.mutedColor}; }
.sp-toast-actions { display: flex; align-items: center; gap: 8px; }
.sp-link-btn { border: 0; background: transparent; color: ${state.accentColor}; font-weight: 600; font-size: 0.8rem; cursor: pointer; }
.sp-close-btn { border: 0; background: transparent; color: ${state.mutedColor}; font-size: 1.2rem; line-height: 1; cursor: pointer; padding: 0 4px; }`;
      extraJs = `const toast = document.querySelector('.${cls}');
const closeBtn = document.querySelector('.${cls} .sp-close-btn');
const undoBtn = document.querySelector('.${cls} .sp-link-btn');
if (toast && closeBtn) {
  closeBtn.addEventListener('click', () => { toast.style.opacity = '0.35'; toast.setAttribute('data-dismissed', 'true'); });
}
if (toast && undoBtn) {
  undoBtn.addEventListener('click', () => { toast.style.opacity = '1'; toast.removeAttribute('data-dismissed'); });
}`;
      break;
    }

    case 'segmented-tabs': {
      html = `<div class="${cls}">
  ${freeSvg}
  <div class="sp-tab-list" role="tablist" aria-label="Section tabs">
    <button type="button" role="tab" aria-selected="true" class="sp-tab is-active" data-copy="${description}">${label}</button>
    <button type="button" role="tab" aria-selected="false" class="sp-tab" data-copy="Fluid spacing and semantic container rules built for responsive viewports.">${title}</button>
    <button type="button" role="tab" aria-selected="false" class="sp-tab" data-copy="Balanced hairline borders and clean CSS custom properties ready to override.">${ctaText}</button>
    <button type="button" role="tab" aria-selected="false" class="sp-tab" data-copy="Compositor-only transforms that respect reduced motion preferences.">${secondaryText}</button>
  </div>
  <p class="sp-tab-panel" role="tabpanel">${description}</p>
</div>`;
      extraCss = `
.${cls} { width: 100%; max-width: 460px; padding: ${pad.y}px ${pad.x}px; }
.sp-tab-list { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; padding: 4px; border-radius: ${Math.max(4, state.borderRadius - 2)}px; background: ${hexToRgba(state.textColor, 0.05)}; margin-bottom: 14px; }
.sp-tab { border: 0; background: transparent; color: ${state.mutedColor}; font-family: inherit; font-size: ${(0.82 * scale).toFixed(3)}rem; font-weight: ${state.fontWeight}; padding: 8px 6px; border-radius: ${Math.max(3, state.borderRadius - 4)}px; cursor: pointer; white-space: nowrap; transition: background 150ms ease, color 150ms ease; }
.sp-tab.is-active { background: ${state.accentColor}; color: ${state.accentInk}; }
.sp-tab-panel { margin: 0; font-size: ${(0.88 * scale).toFixed(3)}rem; line-height: 1.55; color: ${state.mutedColor}; }`;
      extraJs = `const panel = document.querySelector('.${cls} .sp-tab-panel');
document.querySelectorAll('.${cls} .sp-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.${cls} .sp-tab').forEach((t) => { t.classList.remove('is-active'); t.setAttribute('aria-selected', 'false'); });
    tab.classList.add('is-active');
    tab.setAttribute('aria-selected', 'true');
    if (panel) panel.textContent = tab.dataset.copy || '';
  });
});`;
      break;
    }

    case 'editorial-quote': {
      html = `<figure class="${cls}">
  ${freeSvg}
  <p class="sp-kicker">${label} · ${secondaryText}</p>
  <blockquote class="sp-quote">“${title}”</blockquote>
  <figcaption class="sp-cite">${description}</figcaption>
</figure>`;
      extraCss = `
.${cls} { width: 100%; max-width: 540px; margin: 0; text-align: center; padding: ${Math.round(pad.y * 1.15)}px ${pad.x}px; border-left: 0; border-right: 0; border-radius: 0; }
.sp-quote { margin: 12px auto 16px; font-size: ${(1.55 * scale).toFixed(3)}rem; font-weight: ${state.fontWeight}; line-height: 1.35; font-style: italic; max-width: 34ch; text-wrap: balance; }
.sp-cite { font-family: "DM Sans", sans-serif; font-size: ${(0.82 * scale).toFixed(3)}rem; color: ${state.mutedColor}; }`;
      break;
    }

    case 'breadcrumb-trail': {
      html = `<nav class="${cls}" aria-label="Breadcrumb">
  ${freeSvg}
  <ol class="sp-bc-list">
    <li><a href="#library" class="sp-bc-link">${leadSvg}<span>${label}</span></a></li>
    <li class="sp-bc-sep" aria-hidden="true">/</li>
    <li><a href="#foundations" class="sp-bc-link">${title}</a></li>
    <li class="sp-bc-sep" aria-hidden="true">/</li>
    <li aria-current="page" class="sp-bc-current">${description}</li>
  </ol>
</nav>`;
      extraCss = `
.${cls} { display: inline-block; max-width: 100%; padding: ${pad.y}px ${pad.x}px; }
.sp-bc-list { list-style: none; margin: 0; padding: 0; display: flex; align-items: center; gap: 10px; font-size: ${(0.88 * scale).toFixed(3)}rem; flex-wrap: nowrap; }
.sp-bc-link { display: inline-flex; align-items: center; gap: 6px; color: ${state.mutedColor}; text-decoration: none; white-space: nowrap; }
.sp-bc-link:hover { color: ${state.accentColor}; }
.sp-bc-sep { color: ${state.borderColor}; user-select: none; }
.sp-bc-current { color: ${state.textColor}; font-weight: ${state.fontWeight}; white-space: nowrap; }`;
      break;
    }

    case 'empty-state': {
      html = `<section class="${cls}">
  ${freeSvg}
  <div class="sp-emblem">${leadSvg || `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="${state.accentColor}" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 12h6M12 9v6"/></svg>`}</div>
  <p class="sp-kicker" style="margin-top:14px">${label}</p>
  <h3 class="sp-empty-title">${title}</h3>
  <p class="sp-empty-desc">${description}</p>
  <div class="sp-empty-actions">
    <button type="button" class="sp-btn">${ctaText}</button>
    <button type="button" class="sp-btn-ghost">${secondaryText}</button>
  </div>
</section>`;
      extraCss = `
.${cls} { width: 100%; max-width: 420px; text-align: center; padding: ${Math.round(pad.y * 1.15)}px ${pad.x}px; }
.sp-emblem { width: 54px; height: 54px; margin: 0 auto; border-radius: 999px; border: 1px solid ${state.borderColor}; display: grid; place-items: center; background: ${hexToRgba(state.accentColor, 0.08)}; }
.sp-empty-title { margin: 4px 0 8px; font-size: ${(1.25 * scale).toFixed(3)}rem; font-weight: ${state.fontWeight}; }
.sp-empty-desc { margin: 0 auto 20px; max-width: 34ch; font-size: ${(0.86 * scale).toFixed(3)}rem; line-height: 1.55; color: ${state.mutedColor}; }
.sp-empty-actions { display: inline-flex; gap: 10px; align-items: center; }
.sp-btn-ghost { border: 1px solid ${state.borderColor}; background: transparent; color: ${state.textColor}; border-radius: ${Math.max(4, state.borderRadius - 2)}px; padding: 9px 15px; font-size: ${(0.84 * scale).toFixed(3)}rem; font-weight: 500; cursor: pointer; }`;
      break;
    }

    case 'split-compare': {
      html = `<div class="${cls}">
  ${freeSvg}
  <div class="sp-compare-stage">
    <div class="sp-pane sp-pane-before">
      <span class="sp-pane-tag">${label}</span>
      <div class="sp-wire">
        <div class="sp-wire-line" style="width:55%"></div>
        <div class="sp-wire-line" style="width:82%"></div>
        <div class="sp-wire-line" style="width:40%"></div>
      </div>
    </div>
    <div class="sp-pane sp-pane-after" style="width:50%">
      <span class="sp-pane-tag" style="color:${state.accentInk};background:${state.accentColor}">${title}</span>
      <div class="sp-wire-refined">
        <div style="font-size:1.1rem;font-weight:700;margin-bottom:6px">Refined Typography</div>
        <div style="font-size:0.78rem;opacity:0.8">Balanced measure and crisp contrast.</div>
      </div>
    </div>
    <div class="sp-divider" style="left:50%">
      <span class="sp-handle" aria-hidden="true">↔</span>
    </div>
    <input type="range" min="10" max="90" value="50" class="sp-range" aria-label="Comparison position" />
  </div>
  <div class="sp-compare-foot">
    <span>${description}</span>
    <strong class="sp-pct" style="font-variant-numeric:tabular-nums">50%</strong>
  </div>
</div>`;
      extraCss = `
.${cls} { width: 100%; max-width: 480px; }
.sp-compare-stage { position: relative; height: 170px; overflow: hidden; user-select: none; border-bottom: 1px solid ${state.borderColor}; }
.sp-pane { position: absolute; inset: 0; padding: 18px; display: flex; flex-direction: column; justify-content: flex-end; }
.sp-pane-before { background: ${hexToRgba(state.textColor, 0.05)}; }
.sp-pane-after { background: ${state.surfaceMode === 'solid' ? hexToRgba(state.accentColor, 0.14) : bg}; overflow: hidden; white-space: nowrap; }
.sp-pane-tag { position: absolute; top: 12px; left: 12px; font-size: 0.72rem; font-weight: 600; padding: 3px 8px; border-radius: 5px; background: ${hexToRgba(state.textColor, 0.1)}; color: ${state.textColor}; }
.sp-wire { display: grid; gap: 10px; max-width: 240px; }
.sp-wire-line { height: 10px; border-radius: 4px; background: ${hexToRgba(state.textColor, 0.16)}; }
.sp-divider { position: absolute; top: 0; bottom: 0; width: 2px; background: ${state.accentColor}; pointer-events: none; transform: translateX(-50%); }
.sp-handle { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 28px; height: 28px; border-radius: 999px; background: ${state.accentColor}; color: ${state.accentInk}; display: grid; place-items: center; font-size: 0.75rem; font-weight: 700; }
.sp-range { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: ew-resize; margin: 0; }
.sp-compare-foot { display: flex; justify-content: space-between; gap: 12px; padding: 12px ${pad.x}px; font-size: ${(0.78 * scale).toFixed(3)}rem; color: ${state.mutedColor}; }`;
      extraJs = `const range = document.querySelector('.${cls} .sp-range');
const after = document.querySelector('.${cls} .sp-pane-after');
const divider = document.querySelector('.${cls} .sp-divider');
const pct = document.querySelector('.${cls} .sp-pct');
if (range && after && divider) {
  range.addEventListener('input', () => {
    const v = range.value + '%';
    after.style.width = v;
    divider.style.left = v;
    if (pct) pct.textContent = v;
  });
}`;
      break;
    }

    case 'radial-gauge': {
      const val = Math.max(0, Math.min(100, parseInt(state.metricValue, 10) || 78));
      const r = 46;
      const c = 2 * Math.PI * r;
      const offset = (c * (1 - val / 100)).toFixed(1);
      html = `<article class="${cls}">
  ${cornerSvg}${freeSvg}
  <div class="sp-gauge-wrap">
    <svg viewBox="0 0 120 120" width="128" height="128" aria-hidden="true">
      <circle cx="60" cy="60" r="${r}" fill="none" stroke="${hexToRgba(state.textColor, 0.1)}" stroke-width="9"/>
      <circle class="sp-gauge-arc" cx="60" cy="60" r="${r}" fill="none" stroke="${state.accentColor}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset}" transform="rotate(-90 60 60)"/>
    </svg>
    <div class="sp-gauge-val"><span class="sp-gauge-num">${val}</span><small>%</small></div>
  </div>
  <h3 class="sp-g-title">${title}</h3>
  <p class="sp-g-desc">${description}</p>
  <label class="sp-g-label">
    <span>${ctaText}</span>
    <input type="range" min="0" max="100" value="${val}" class="sp-g-slider" />
  </label>
</article>`;
      extraCss = `
.${cls} { width: 100%; max-width: 280px; text-align: center; padding: ${pad.y}px ${pad.x}px; }
.sp-gauge-wrap { position: relative; width: 128px; height: 128px; margin: 0 auto 12px; display: grid; place-items: center; }
.sp-gauge-arc { transition: stroke-dashoffset 180ms ease; }
.sp-gauge-val { position: absolute; font-size: ${(1.7 * scale).toFixed(3)}rem; font-weight: ${state.fontWeight}; font-variant-numeric: tabular-nums; }
.sp-gauge-val small { font-size: 0.9rem; color: ${state.mutedColor}; margin-left: 1px; }
.sp-g-title { margin: 0 0 4px; font-size: ${(1.02 * scale).toFixed(3)}rem; font-weight: 600; }
.sp-g-desc { margin: 0 0 14px; font-size: ${(0.8 * scale).toFixed(3)}rem; color: ${state.mutedColor}; }
.sp-g-label { display: grid; gap: 6px; font-size: 0.74rem; color: ${state.mutedColor}; text-align: left; }
.sp-g-slider { width: 100%; accent-color: ${state.accentColor}; }`;
      extraJs = `const slider = document.querySelector('.${cls} .sp-g-slider');
const arc = document.querySelector('.${cls} .sp-gauge-arc');
const num = document.querySelector('.${cls} .sp-gauge-num');
const circ = ${c.toFixed(2)};
if (slider && arc && num) {
  slider.addEventListener('input', () => {
    const v = Number(slider.value);
    arc.setAttribute('stroke-dashoffset', (circ * (1 - v / 100)).toFixed(1));
    num.textContent = String(v);
  });
}`;
      break;
    }

    case 'step-timeline': {
      html = `<ol class="${cls}">
  ${freeSvg}
  <li class="sp-step is-done">
    <span class="sp-dot">1</span>
    <div>
      <strong>${label}</strong>
      <p>Choose from essentials to niche print-inspired widgets.</p>
    </div>
  </li>
  <li class="sp-step is-active">
    <span class="sp-dot">2</span>
    <div>
      <strong>${title}</strong>
      <p>Adjust palette, gradient angle, SVG stroke, and effects.</p>
    </div>
  </li>
  <li class="sp-step">
    <span class="sp-dot">3</span>
    <div>
      <strong>${description}</strong>
      <p>${secondaryText} · Zero external packages required.</p>
    </div>
  </li>
</ol>`;
      extraCss = `
.${cls} { list-style: none; margin: 0; width: 100%; max-width: 420px; padding: ${pad.y}px ${pad.x}px; display: grid; gap: 18px; }
.sp-step { position: relative; display: grid; grid-template-columns: 28px 1fr; gap: 12px; align-items: start; }
.sp-step:not(:last-child)::after { content: ""; position: absolute; left: 13px; top: 30px; bottom: -16px; width: 1px; background: ${state.borderColor}; }
.sp-dot { width: 28px; height: 28px; border-radius: 999px; border: 1px solid ${state.borderColor}; display: grid; place-items: center; font-size: 0.78rem; font-weight: 600; font-variant-numeric: tabular-nums; color: ${state.mutedColor}; background: ${state.bgColor}; }
.sp-step.is-done .sp-dot { background: ${state.accentColor}; border-color: ${state.accentColor}; color: ${state.accentInk}; }
.sp-step.is-active .sp-dot { border-color: ${state.accentColor}; color: ${state.accentColor}; }
.sp-step strong { display: block; font-size: ${(0.92 * scale).toFixed(3)}rem; font-weight: ${state.fontWeight}; margin-bottom: 2px; }
.sp-step p { margin: 0; font-size: ${(0.8 * scale).toFixed(3)}rem; color: ${state.mutedColor}; line-height: 1.45; }`;
      break;
    }

    case 'keycap-combo': {
      html = `<div class="${cls}">
  ${freeSvg}
  <div class="sp-kicker" style="display:flex;align-items:center;gap:8px;margin-bottom:10px">${leadSvg}<span>${label}</span></div>
  <div class="sp-keys">
    <kbd class="sp-key">${title}</kbd>
    <span class="sp-plus">+</span>
    <kbd class="sp-key">${description}</kbd>
    <span class="sp-plus">+</span>
    <kbd class="sp-key sp-key-accent">${ctaText}</kbd>
  </div>
  <p class="sp-key-note">${secondaryText}</p>
</div>`;
      extraCss = `
.${cls} { display: inline-block; padding: ${pad.y}px ${pad.x}px; }
.sp-keys { display: flex; align-items: center; gap: 10px; }
.sp-key { display: inline-grid; place-items: center; min-width: 44px; height: 42px; padding: 0 12px; font-family: ${font}; font-size: ${(0.95 * scale).toFixed(3)}rem; font-weight: ${state.fontWeight}; color: ${state.textColor}; background: ${state.bgColor}; border: 1px solid ${state.borderColor}; border-bottom-width: 3px; border-radius: ${Math.max(4, state.borderRadius)}px; box-shadow: 0 2px 0 ${hexToRgba(state.textColor, 0.08)}; }
.sp-key-accent { background: ${state.accentColor}; color: ${state.accentInk}; border-color: ${state.accentColor}; }
.sp-plus { color: ${state.mutedColor}; font-size: 0.9rem; }
.sp-key-note { margin: 12px 0 0; font-size: ${(0.78 * scale).toFixed(3)}rem; color: ${state.mutedColor}; }`;
      break;
    }

    case 'magnetic-card': {
      html = `<article class="${cls}">
  ${cornerSvg}${freeSvg}
  <p class="sp-kicker">${label}</p>
  <h3 class="sp-mag-title">${title}</h3>
  <p class="sp-mag-desc">${description}</p>
  <div class="sp-mag-foot">
    <span>${secondaryText}</span>
    <button type="button" class="sp-btn">${ctaText}</button>
  </div>
</article>`;
      extraCss = `
.${cls} { width: 100%; max-width: 380px; padding: ${Math.round(pad.y * 1.1)}px ${pad.x}px; cursor: default; }
.sp-mag-title { margin: 4px 0 10px; font-size: ${(1.45 * scale).toFixed(3)}rem; font-weight: ${state.fontWeight}; line-height: 1.15; letter-spacing: -0.025em; }
.sp-mag-desc { margin: 0 0 24px; font-size: ${(0.9 * scale).toFixed(3)}rem; color: ${state.mutedColor}; line-height: 1.55; }
.sp-mag-foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding-top: 14px; border-top: 1px solid ${state.borderColor}; font-size: ${(0.76 * scale).toFixed(3)}rem; color: ${state.mutedColor}; }`;
      break;
    }

    case 'ticket-stub': {
      html = `<article class="${cls}">
  ${freeSvg}
  <div class="sp-ticket-main">
    <div style="display:flex;align-items:center;gap:8px;color:${state.accentColor};font-size:0.78rem;font-weight:600;margin-bottom:8px">
      ${leadSvg}
      <span>${label}</span>
    </div>
    <h3 class="sp-ticket-title">${title}</h3>
    <p class="sp-ticket-desc">${description}</p>
    <div class="sp-ticket-meta">
      <span>${ctaText}</span>
      <span>·</span>
      <span>${metricValue}</span>
    </div>
  </div>
  <div class="sp-stub-col">
    <svg viewBox="0 0 36 86" width="32" height="78" aria-hidden="true">
      <rect x="0" y="0" width="36" height="3" fill="${state.textColor}"/>
      <rect x="0" y="6" width="36" height="1.5" fill="${state.textColor}"/>
      <rect x="0" y="10" width="36" height="4" fill="${state.textColor}"/>
      <rect x="0" y="18" width="36" height="2" fill="${state.textColor}"/>
      <rect x="0" y="23" width="36" height="5" fill="${state.textColor}"/>
      <rect x="0" y="31" width="36" height="2" fill="${state.textColor}"/>
      <rect x="0" y="36" width="36" height="1.5" fill="${state.textColor}"/>
      <rect x="0" y="40" width="36" height="6" fill="${state.textColor}"/>
      <rect x="0" y="49" width="36" height="2" fill="${state.textColor}"/>
      <rect x="0" y="54" width="36" height="4" fill="${state.textColor}"/>
      <rect x="0" y="61" width="36" height="1.5" fill="${state.textColor}"/>
      <rect x="0" y="66" width="36" height="5" fill="${state.textColor}"/>
      <rect x="0" y="74" width="36" height="2" fill="${state.textColor}"/>
      <rect x="0" y="79" width="36" height="4" fill="${state.textColor}"/>
    </svg>
    <span class="sp-ticket-no">${secondaryText}</span>
  </div>
</article>`;
      extraCss = `
.${cls} { display: grid; grid-template-columns: 1fr 104px; width: 100%; max-width: 460px; }
.sp-ticket-main { padding: ${pad.y}px ${pad.x}px; min-width: 0; }
.sp-ticket-title { margin: 0 0 6px; font-size: ${(1.3 * scale).toFixed(3)}rem; font-weight: ${state.fontWeight}; line-height: 1.18; }
.sp-ticket-desc { margin: 0 0 18px; font-size: ${(0.84 * scale).toFixed(3)}rem; color: ${state.mutedColor}; }
.sp-ticket-meta { display: flex; gap: 8px; font-size: ${(0.78 * scale).toFixed(3)}rem; font-variant-numeric: tabular-nums; color: ${state.textColor}; font-weight: 500; }
.sp-stub-col { border-left: 1px dashed ${state.borderColor}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 14px 10px; background: ${hexToRgba(state.textColor, 0.03)}; }
.sp-ticket-no { font-family: "JetBrains Mono", monospace; font-size: 0.62rem; color: ${state.mutedColor}; white-space: nowrap; }`;
      break;
    }

    case 'grain-banner': {
      html = `<section class="${cls}">
  ${cornerSvg}${freeSvg}
  <p class="sp-kicker">${label} · ${secondaryText}</p>
  <h3 class="sp-banner-title">${title}</h3>
  <p class="sp-banner-desc">${description}</p>
  <button type="button" class="sp-btn">${ctaText}</button>
</section>`;
      extraCss = `
.${cls} { width: 100%; max-width: 560px; padding: ${Math.round(pad.y * 1.2)}px ${Math.round(pad.x * 1.15)}px; }
.sp-banner-title { margin: 6px 0 10px; font-size: ${(1.85 * scale).toFixed(3)}rem; font-weight: ${state.fontWeight}; line-height: 1.12; letter-spacing: -0.025em; max-width: 22ch; text-wrap: balance; }
.sp-banner-desc { margin: 0 0 20px; font-size: ${(0.92 * scale).toFixed(3)}rem; line-height: 1.55; color: ${state.mutedColor}; max-width: 46ch; }`;
      break;
    }

    case 'bento-spotlight':
    default: {
      html = `<article class="${cls}">
  ${cornerSvg}${freeSvg}
  <div class="sp-bento-grid-bg" aria-hidden="true"></div>
  <div style="position:relative;z-index:1">
    <p class="sp-kicker">${label} · ${secondaryText}</p>
    <h3 class="sp-bento-title">${title}</h3>
    <p class="sp-bento-desc">${description}</p>
    <button type="button" class="sp-btn">${ctaText}</button>
  </div>
</article>`;
      extraCss = `
.${cls} { width: 100%; max-width: 520px; padding: ${Math.round(pad.y * 1.2)}px ${Math.round(pad.x * 1.1)}px; }
.sp-bento-grid-bg { position: absolute; inset: 0; pointer-events: none; opacity: 0.45; background-image: linear-gradient(to right, ${hexToRgba(state.textColor, 0.06)} 1px, transparent 1px), linear-gradient(to bottom, ${hexToRgba(state.textColor, 0.06)} 1px, transparent 1px); background-size: 28px 28px; mask-image: radial-gradient(ellipse at top right, black 20%, transparent 72%); -webkit-mask-image: radial-gradient(ellipse at top right, black 20%, transparent 72%); }
.sp-bento-title { margin: 4px 0 10px; font-size: ${(1.65 * scale).toFixed(3)}rem; font-weight: ${state.fontWeight}; line-height: 1.15; letter-spacing: -0.025em; }
.sp-bento-desc { margin: 0 0 22px; font-size: ${(0.9 * scale).toFixed(3)}rem; line-height: 1.55; color: ${state.mutedColor}; max-width: 44ch; }`;
      break;
    }
  }

  return {
    className: cls,
    html: appendInsideRoot(html, freeDraw),
    css: [baseSurfaceCss.trim(), extraCss.trim(), effectCss].filter(Boolean).join('\n\n'),
    js: [extraJs.trim(), effectJs.trim()].filter(Boolean).join('\n\n'),
  };
}

function buildTailwindSnippet(
  comp: SpecimenComponentDef,
  state: CustomizerState,
  parts: ComponentParts
): string {
  const radiusClass =
    state.borderRadius <= 2
      ? 'rounded-none'
      : state.borderRadius <= 6
      ? 'rounded-md'
      : state.borderRadius <= 10
      ? 'rounded-lg'
      : state.borderRadius <= 14
      ? 'rounded-xl'
      : 'rounded-2xl';
  const padClass =
    state.paddingScale === 'compact'
      ? 'px-4 py-3'
      : state.paddingScale === 'spacious'
      ? 'px-7 py-6'
      : 'px-5 py-4';
  const shadowClass =
    state.stylePreset === 'brutalist' || state.shadowDepth === 'hard'
      ? 'shadow-[4px_4px_0_0_currentColor]'
      : state.shadowDepth === 'soft'
      ? 'shadow-lg'
      : state.shadowDepth === 'hairline'
      ? 'shadow-sm'
      : 'shadow-none';
  const fontClass =
    state.fontFamily === 'serif'
      ? 'font-serif'
      : state.fontFamily === 'mono'
      ? 'font-mono'
      : 'font-sans';
  const bgStyle = getSurfaceBackground(state);
  const svg = getSvgHtml(state, 'shrink-0');
  const freeSvg =
    state.svgPosition === 'free' && svg
      ? `<span class="absolute -translate-x-1/2 -translate-y-1/2" style="left:${clampSvgPercent(state.svgX, 82)}%;top:${clampSvgPercent(state.svgY, 16)}%;z-index:3;pointer-events:none">${svg}</span>`
      : '';
  const freeDrawOverlay =
    Array.isArray(state.freeDrawItems) && state.freeDrawItems.length > 0
      ? buildFreeDrawMarkup(state.freeDrawItems).replace(
          'class="sp-freedraw"',
          'class="sp-freedraw absolute inset-0 z-[30] overflow-hidden pointer-events-none"'
        )
      : '';
  const activeEffects = getActiveEffects(state);
  const effectNotes =
    activeEffects.length > 0
      ? `\n/* Stacked effects: ${activeEffects.join(' + ')} (${state.effectIntensity}%) */\n${buildEffectCss('fx-surface', state)}`
      : '';
  const hasGlass = state.stylePreset === 'glass' || activeEffects.includes('glass');
  const hasLift = activeEffects.includes('lift');
  const twEffects = activeEffects.length > 0 ? 'fx-surface' : '';
  const glowShadow = activeEffects.includes('glow')
    ? getBoxShadow(state.shadowDepth, state.stylePreset, state.borderColor, state.accentColor, activeEffects, state.effectIntensity)
    : '';

  const header = `<!-- ${comp.name} — Tailwind CSS v4 (paste into any Tailwind project) -->`;
  const markup = `<div
  class="relative overflow-hidden border ${radiusClass} ${padClass} ${shadowClass} ${fontClass} ${twEffects} ${
    hasGlass ? 'backdrop-blur-md' : ''
  } ${hasLift ? 'transition-transform duration-200 hover:-translate-y-1' : ''}"
  style="background: ${bgStyle}; color: ${state.textColor}; border-color: ${state.borderColor}; border-width: ${state.borderWidth}px; letter-spacing: ${state.letterSpacing}em;${glowShadow ? ` box-shadow: ${glowShadow};` : ''}"
>
  ${state.svgPosition === 'free' ? freeSvg : svg ? `<div class="mb-3">${svg}</div>` : ''}
  <p class="text-xs font-medium mb-1" style="color: ${state.mutedColor}">${escapeHtml(state.label)}</p>
  <h3 class="text-xl font-semibold tracking-tight mb-2">${escapeHtml(state.title)}</h3>
  <p class="text-sm leading-relaxed mb-4" style="color: ${state.mutedColor}">${escapeHtml(state.description)}</p>
  <button
    type="button"
    class="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-opacity hover:opacity-90"
    style="background: ${state.accentColor}; color: ${state.accentInk};"
  >
    ${escapeHtml(state.ctaText)}
  </button>
  ${freeDrawOverlay}
</div>`;

  if (!parts.js && !effectNotes) {
    return `${header}\n${markup}`;
  }
  return `${header}\n${markup}${
    effectNotes ? `\n\n<style>${effectNotes}\n</style>` : ''
  }${parts.js ? `\n\n<script>\n${parts.js}\n</script>` : ''}`;
}

export function generateCode(
  comp: SpecimenComponentDef,
  state: CustomizerState,
  format: CodeFormat
): string {
  const parts = buildComponentParts(comp, state);
  const pascal = comp.id
    .split('-')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');

  switch (format) {
    case 'tailwind':
      return buildTailwindSnippet(comp, state, parts);

    case 'vanilla':
      return `<!-- ${comp.name} — Vanilla HTML & CSS -->
${parts.html}

<style>
${parts.css}
</style>${parts.js ? `\n\n<script>\n${parts.js}\n</script>` : ''}`;

    case 'html':
      return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(comp.name)}</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 32px;
      background: #f5f5f3;
    }
${parts.css
  .split('\n')
  .map((l) => '    ' + l)
  .join('\n')}
  </style>
</head>
<body>
${parts.html
  .split('\n')
  .map((l) => '  ' + l)
  .join('\n')}${
        parts.js
          ? `\n  <script>\n${parts.js
              .split('\n')
              .map((l) => '    ' + l)
              .join('\n')}\n  </script>`
          : ''
      }
</body>
</html>`;

    case 'react': {
      const jsxBody = parts.html
        .replace(/\bclass=/g, 'className=')
        .replace(/\bfor=/g, 'htmlFor=')
        .replace(
          /\b(fill-opacity|stroke-opacity|stroke-width|stroke-linecap|stroke-linejoin|stroke-dasharray|stroke-dashoffset|vector-effect|text-anchor|dominant-baseline|font-size|font-family|font-weight|pointer-events|clip-path|stop-color|stop-opacity)=/g,
          (match) => `${camelizeSvgAttr(match.slice(0, -1))}=`
        )
        .replace(/aria-hidden="true"/g, 'aria-hidden={true}')
        .replace(/style="([^"]*)"/g, (_match, style: string) => `style=${styleStringToJsx(style)}`)
        .replace(/(<details\b[^>]*?)\sopen(?=[\s>])/g, '$1 defaultOpen');
      return `import React from 'react';

// ${comp.name} — React + TypeScript
export function ${pascal}() {
  return (
    <>
${jsxBody
  .split('\n')
  .map((l) => '      ' + l)
  .join('\n')}
      <style>{\`
${parts.css}
      \`}</style>
    </>
  );
}`;
    }

    case 'vue':
      return `<script setup lang="ts">
// ${comp.name} — Vue 3 Single File Component${
        parts.js ? `\nimport { onMounted } from 'vue';\nonMounted(() => {\n${parts.js}\n});` : ''
      }
</script>

<template>
${parts.html
  .split('\n')
  .map((l) => '  ' + l)
  .join('\n')}
</template>

<style scoped>
${parts.css}
</style>`;

    case 'svelte':
      return `<script lang="ts">
  // ${comp.name} — Svelte 5 Component${
        parts.js ? `\n  import { onMount } from 'svelte';\n  onMount(() => {\n${parts.js}\n  });` : ''
      }
</script>

${parts.html}

<style>
${parts.css}
</style>`;
  }
}

export function getFormatExtension(format: CodeFormat): string {
  switch (format) {
    case 'tailwind':
    case 'vanilla':
    case 'html':
      return 'html';
    case 'react':
      return 'tsx';
    case 'vue':
      return 'vue';
    case 'svelte':
      return 'svelte';
  }
}

function getBackdropCss(backdrop: StageBackdrop, theme: ThemeDefinition): string {
  switch (backdrop) {
    case 'light':
      return 'background: #fafaf9; color: #18181b;';
    case 'dark':
      return 'background: #121317; color: #f4f4f5;';
    case 'grid':
      return `background-color: ${theme.tokens.bgSubtle}; background-image: linear-gradient(to right, ${theme.tokens.borderHairline} 1px, transparent 1px), linear-gradient(to bottom, ${theme.tokens.borderHairline} 1px, transparent 1px); background-size: 24px 24px;`;
    case 'checker':
      return 'background-color: #f3f4f6; background-image: linear-gradient(45deg, rgba(15,23,42,0.06) 25%, transparent 25%), linear-gradient(-45deg, rgba(15,23,42,0.06) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(15,23,42,0.06) 75%), linear-gradient(-45deg, transparent 75%, rgba(15,23,42,0.06) 75%); background-size: 20px 20px; background-position: 0 0, 0 10px, 10px -10px, -10px 0;';
    case 'surface':
    default:
      return `background: ${theme.tokens.bgSubtle};`;
  }
}

function buildFreeDrawScript(className: string, state: CustomizerState): string {
  const initialItems = safeJsonForScript(sanitizeFreeDrawItems(state.freeDrawItems));
  const initialConfig = safeJsonForScript({
    tool: state.freeDrawTool ?? 'select',
    color: state.freeDrawColor ?? state.accentColor,
    strokeWidth: Math.max(1, Math.min(64, Number(state.freeDrawStrokeWidth) || 4)),
    opacity: Math.max(20, Math.min(100, Number(state.freeDrawOpacity) || 100)),
    fill: Boolean(state.freeDrawFill),
    fontSize: Math.max(8, Math.min(140, Number(state.freeDrawFontSize) || 24)),
    text: state.freeDrawText ?? 'Hello',
    accent: state.accentColor,
  });

  return `<script>(function(){
  try {
    var surface = document.querySelector(${JSON.stringify(`.${className}`)});
    if (!surface) return;
    var layer = surface.querySelector('.sp-freedraw');
    if (!layer) {
      layer = document.createElement('span');
      layer.className = 'sp-freedraw';
      layer.setAttribute('aria-hidden', 'true');
      surface.appendChild(layer);
    }
    var items = ${initialItems};
    var config = ${initialConfig};
    var selectedId = null;
    var drag = null;
    var draft = null;
    var seq = 0;
    var suppressClickUntil = 0;

    function clamp(v, min, max) { return Math.min(Math.max(v, min), max); }
    function round(v) { return Math.round(v * 100) / 100; }
    function num(v) { return String(round(Number(v) || 0)); }
    function esc(v) {
      return String(v == null ? '' : v)
        .split('&').join('&amp;')
        .split('<').join('&lt;')
        .split('>').join('&gt;')
        .split('"').join('&quot;')
        .split("'").join('&#39;');
    }
    function escText(v) {
      return esc(v).split('{').join('&#123;').split('}').join('&#125;');
    }
    function colorSafe(c) {
      return /^#[0-9a-fA-F]{6}$/.test(String(c || '')) ? String(c).toLowerCase() : config.accent;
    }
    function newId() {
      seq += 1;
      return 'fd-' + Date.now().toString(36) + '-' + seq + Math.random().toString(36).slice(2, 5);
    }
    function modeClass() {
      if (config.tool === 'select') return 'sp-fd-select';
      if (config.tool === 'eraser') return 'sp-fd-erase';
      return 'sp-fd-draw';
    }
    function findItem(id) {
      for (var i = 0; i < items.length; i += 1) {
        if (items[i].id === id) return items[i];
      }
      return null;
    }
    function pctFromClient(clientX, clientY, rect) {
      return {
        x: clamp(round(((clientX - rect.left) / Math.max(1, rect.width)) * 100), 0, 100),
        y: clamp(round(((clientY - rect.top) / Math.max(1, rect.height)) * 100), 0, 100)
      };
    }
    function pointsAttr(points) {
      return points.map(function(p) { return num(p[0]) + ',' + num(p[1]); }).join(' ');
    }
    function shapePath(item) {
      var x = Number(item.x) || 0;
      var y = Number(item.y) || 0;
      var w = Number(item.width) || 12;
      var h = Number(item.height) || 12;
      var cx = x + w / 2;
      var cy = y + h / 2;
      if (item.kind === 'triangle') {
        return 'M ' + num(cx) + ' ' + num(y) + ' L ' + num(x + w) + ' ' + num(y + h) + ' L ' + num(x) + ' ' + num(y + h) + ' Z';
      }
      if (item.kind === 'diamond') {
        return 'M ' + num(cx) + ' ' + num(y) + ' L ' + num(x + w) + ' ' + num(cy) + ' L ' + num(cx) + ' ' + num(y + h) + ' L ' + num(x) + ' ' + num(cy) + ' Z';
      }
      if (item.kind === 'star') {
        var pts = [];
        for (var i = 0; i < 10; i += 1) {
          var angle = -Math.PI / 2 + (i * Math.PI) / 5;
          var scale = i % 2 === 0 ? 1 : 0.42;
          var px = cx + Math.cos(angle) * (w / 2) * scale;
          var py = cy + Math.sin(angle) * (h / 2) * scale;
          pts.push((i === 0 ? 'M ' : 'L ') + num(px) + ' ' + num(py));
        }
        return pts.join(' ') + ' Z';
      }
      if (item.kind === 'heart') {
        return [
          'M ' + num(cx) + ' ' + num(y + h * 0.28),
          'C ' + num(cx - w * 0.08) + ' ' + num(y + h * 0.02) + ' ' + num(x) + ' ' + num(y + h * 0.16) + ' ' + num(x) + ' ' + num(y + h * 0.42),
          'C ' + num(x) + ' ' + num(y + h * 0.72) + ' ' + num(cx) + ' ' + num(y + h * 0.88) + ' ' + num(cx) + ' ' + num(y + h),
          'C ' + num(cx) + ' ' + num(y + h * 0.88) + ' ' + num(x + w) + ' ' + num(y + h * 0.72) + ' ' + num(x + w) + ' ' + num(y + h * 0.42),
          'C ' + num(x + w) + ' ' + num(y + h * 0.16) + ' ' + num(cx + w * 0.08) + ' ' + num(y + h * 0.02) + ' ' + num(cx) + ' ' + num(y + h * 0.28) + ' Z'
        ].join(' ');
      }
      return '';
    }
    function itemMarkup(item) {
      var color = colorSafe(item.color);
      var sw = clamp(Number(item.strokeWidth) || 4, 1, 64);
      var op = clamp(item.opacity == null ? 1 : Number(item.opacity), 0.05, 1);
      var idAttr = 'data-fd-id="' + esc(item.id) + '"';
      var strokeAttrs = 'stroke="' + color + '" stroke-width="' + num(sw) + '" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" opacity="' + num(op) + '"';
      var fill = item.fill ? color : 'none';
      var fillOpacity = item.fill ? ' fill-opacity="0.2"' : '';
      if (item.kind === 'stroke') {
        var pts = item.points && item.points.length ? item.points : [[0, 0]];
        var normalized = pts.length === 1 ? [pts[0], [pts[0][0] + 0.1, pts[0][1] + 0.1]] : pts;
        return '<polyline ' + idAttr + ' points="' + pointsAttr(normalized) + '" fill="none" ' + strokeAttrs + '></polyline>';
      }
      if (item.kind === 'line') {
        return '<line ' + idAttr + ' x1="' + num(item.x1) + '" y1="' + num(item.y1) + '" x2="' + num(item.x2) + '" y2="' + num(item.y2) + '" ' + strokeAttrs + '></line>';
      }
      if (item.kind === 'arrow') {
        var head = item.head && item.head.length >= 3 ? item.head.slice(0, 3) : [];
        var headMarkup = head.length ? '<polygon points="' + pointsAttr(head) + '" fill="' + color + '"></polygon>' : '';
        return '<g ' + idAttr + ' opacity="' + num(op) + '"><line x1="' + num(item.x1) + '" y1="' + num(item.y1) + '" x2="' + num(item.x2) + '" y2="' + num(item.y2) + '" stroke="' + color + '" stroke-width="' + num(sw) + '" stroke-linecap="round" vector-effect="non-scaling-stroke"></line>' + headMarkup + '</g>';
      }
      if (item.kind === 'rect') {
        return '<rect ' + idAttr + ' x="' + num(item.x) + '" y="' + num(item.y) + '" width="' + num(item.width) + '" height="' + num(item.height) + '" fill="' + fill + '"' + fillOpacity + ' ' + strokeAttrs + '></rect>';
      }
      if (item.kind === 'ellipse') {
        var ex = Number(item.x) || 0;
        var ey = Number(item.y) || 0;
        var ew = Number(item.width) || 12;
        var eh = Number(item.height) || 12;
        return '<ellipse ' + idAttr + ' cx="' + num(ex + ew / 2) + '" cy="' + num(ey + eh / 2) + '" rx="' + num(ew / 2) + '" ry="' + num(eh / 2) + '" fill="' + fill + '"' + fillOpacity + ' ' + strokeAttrs + '></ellipse>';
      }
      if (item.kind === 'triangle' || item.kind === 'diamond' || item.kind === 'star' || item.kind === 'heart') {
        return '<path ' + idAttr + ' d="' + shapePath(item) + '" fill="' + fill + '"' + fillOpacity + ' ' + strokeAttrs + '></path>';
      }
      return '';
    }
    function textMarkup(item) {
      var color = colorSafe(item.color);
      var op = clamp(item.opacity == null ? 1 : Number(item.opacity), 0.05, 1);
      var fontSize = Math.round(clamp(Number(item.fontSize) || 24, 8, 140));
      var text = item.text && String(item.text).trim() ? String(item.text) : 'Text';
      return '<span class="sp-fd-text" data-fd-id="' + esc(item.id) + '" style="position:absolute;left:' + num(item.x == null ? 50 : item.x) + '%;top:' + num(item.y == null ? 50 : item.y) + '%;transform:translate(-50%,-50%);color:' + color + ';font-size:' + fontSize + 'px;opacity:' + num(op) + ';white-space:pre;line-height:1.15;font-weight:600;font-family:inherit;letter-spacing:normal;">' + escText(text) + '</span>';
    }
    function boundsFor(item) {
      var r = surface.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        var nodes = layer.querySelectorAll('[data-fd-id]');
        var minX = 100, minY = 100, maxX = 0, maxY = 0, found = false;
        for (var i = 0; i < nodes.length; i += 1) {
          if (nodes[i].getAttribute('data-fd-id') !== item.id) continue;
          var b = nodes[i].getBoundingClientRect();
          if (b.width <= 0 && b.height <= 0) continue;
          found = true;
          minX = Math.min(minX, b.left);
          minY = Math.min(minY, b.top);
          maxX = Math.max(maxX, b.right);
          maxY = Math.max(maxY, b.bottom);
        }
        if (found) {
          return {
            x: ((minX - r.left) / r.width) * 100,
            y: ((minY - r.top) / r.height) * 100,
            w: ((maxX - minX) / r.width) * 100,
            h: ((maxY - minY) / r.height) * 100
          };
        }
      }
      if (item.kind === 'stroke' && item.points && item.points.length) {
        var xs = item.points.map(function(p) { return p[0]; });
        var ys = item.points.map(function(p) { return p[1]; });
        var bx = Math.min.apply(null, xs), by = Math.min.apply(null, ys);
        return { x: bx, y: by, w: Math.max.apply(null, xs) - bx, h: Math.max.apply(null, ys) - by };
      }
      if (item.kind === 'line' || item.kind === 'arrow') {
        var hx = item.head ? item.head.map(function(p) { return p[0]; }) : [];
        var hy = item.head ? item.head.map(function(p) { return p[1]; }) : [];
        var lx = [Number(item.x1) || 0, Number(item.x2) || 0].concat(hx);
        var ly = [Number(item.y1) || 0, Number(item.y2) || 0].concat(hy);
        var lminX = Math.min.apply(null, lx), lminY = Math.min.apply(null, ly);
        return { x: lminX, y: lminY, w: Math.max.apply(null, lx) - lminX, h: Math.max.apply(null, ly) - lminY };
      }
      if (item.kind === 'text') {
        return { x: (Number(item.x) || 50) - 6, y: (Number(item.y) || 50) - 4, w: 12, h: 8 };
      }
      return { x: Number(item.x) || 0, y: Number(item.y) || 0, w: Number(item.width) || 12, h: Number(item.height) || 12 };
    }
    function render() {
      var svgParts = [];
      var textParts = [];
      for (var i = 0; i < items.length; i += 1) {
        if (items[i].kind === 'text') textParts.push(textMarkup(items[i]));
        else svgParts.push(itemMarkup(items[i]));
      }
      if (draft) {
        if (draft.kind === 'text') textParts.push(textMarkup(draft));
        else svgParts.push(itemMarkup(draft));
      }
      layer.className = 'sp-freedraw ' + modeClass();
      layer.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="display:block;width:100%;height:100%;overflow:visible">' + svgParts.join('') + '</svg>' + textParts.join('');
      if (selectedId && config.tool === 'select') {
        var selItem = findItem(selectedId);
        var svgEl = layer.querySelector('svg');
        if (selItem && svgEl) {
          var b = boundsFor(selItem);
          if (b) {
            var pad = 1.8;
            var sx = clamp(b.x - pad, 0, 100);
            var sy = clamp(b.y - pad, 0, 100);
            var sw = clamp(b.w + pad * 2, 0.5, 100 - sx);
            var sh = clamp(b.h + pad * 2, 0.5, 100 - sy);
            var selRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            selRect.setAttribute('class', 'sp-fd-selection');
            selRect.setAttribute('x', num(sx));
            selRect.setAttribute('y', num(sy));
            selRect.setAttribute('width', num(sw));
            selRect.setAttribute('height', num(sh));
            svgEl.appendChild(selRect);
          }
        }
      }
    }
    function post() {
      window.parent.postMessage({
        source: 'graft-preview',
        type: 'graft-freedraw-update',
        items: items
      }, '*');
    }
    function computeArrowHead(x1, y1, x2, y2, rect, sizePx) {
      var dxPx = ((x2 - x1) / 100) * Math.max(1, rect.width);
      var dyPx = ((y2 - y1) / 100) * Math.max(1, rect.height);
      var len = Math.sqrt(dxPx * dxPx + dyPx * dyPx);
      if (len < 0.001) return [];
      var ux = dxPx / len;
      var uy = dyPx / len;
      var headLen = Math.min(sizePx * 1.4, len * 0.68);
      var halfW = Math.min(sizePx * 0.9, len * 0.48);
      var baseX = -ux * headLen;
      var baseY = -uy * headLen;
      var perpX = -uy * halfW;
      var perpY = ux * halfW;
      function toPct(dx, dy) {
        return [
          clamp(x2 + (dx / Math.max(1, rect.width)) * 100, 0, 100),
          clamp(y2 + (dy / Math.max(1, rect.height)) * 100, 0, 100)
        ];
      }
      return [[x2, y2], toPct(baseX + perpX, baseY + perpY), toPct(baseX - perpX, baseY - perpY)];
    }
    function applyMove(item, start, dx, dy) {
      if (start.kind === 'stroke') {
        item.points = start.points.map(function(p) {
          return [clamp(p[0] + dx, 0, 100), clamp(p[1] + dy, 0, 100)];
        });
      } else if (start.kind === 'line' || start.kind === 'arrow') {
        item.x1 = clamp(start.x1 + dx, 0, 100);
        item.y1 = clamp(start.y1 + dy, 0, 100);
        item.x2 = clamp(start.x2 + dx, 0, 100);
        item.y2 = clamp(start.y2 + dy, 0, 100);
        if (start.head) {
          item.head = start.head.map(function(p) {
            return [clamp(p[0] + dx, 0, 100), clamp(p[1] + dy, 0, 100)];
          });
        }
      } else if (start.kind === 'text') {
        item.x = clamp(start.x + dx, 0, 100);
        item.y = clamp(start.y + dy, 0, 100);
      } else {
        item.x = clamp(start.x + dx, 0, 100 - (start.width || 0));
        item.y = clamp(start.y + dy, 0, 100 - (start.height || 0));
      }
    }

    surface.addEventListener('pointerdown', function(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var target = e.target;
      var itemNode = target && target.closest ? target.closest('[data-fd-id]') : null;
      var item = itemNode ? findItem(itemNode.getAttribute('data-fd-id')) : null;
      var tool = config.tool;
      var rect = surface.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      if (tool === 'eraser') {
        if (!item) return;
        e.preventDefault();
        e.stopPropagation();
        items = items.filter(function(it) { return it.id !== item.id; });
        if (selectedId === item.id) selectedId = null;
        suppressClickUntil = Date.now() + 120;
        render();
        post();
        return;
      }

      if (tool === 'select') {
        if (!item) return;
        e.preventDefault();
        e.stopPropagation();
        selectedId = item.id;
        suppressClickUntil = Date.now() + 120;
        drag = {
          mode: 'move',
          pointerId: e.pointerId,
          rect: rect,
          startClientX: e.clientX,
          startClientY: e.clientY,
          startItem: JSON.parse(JSON.stringify(item)),
          moved: false
        };
        try { surface.setPointerCapture(e.pointerId); } catch (err) {}
        render();
        return;
      }

      if (tool === 'text') {
        if (!layer.contains(target)) return;
        e.preventDefault();
        e.stopPropagation();
        var tpos = pctFromClient(e.clientX, e.clientY, rect);
        var textValue = String(config.text || '').trim() || 'Text';
        var textItem = {
          id: newId(),
          kind: 'text',
          color: colorSafe(config.color),
          strokeWidth: 2,
          opacity: clamp((Number(config.opacity) || 100) / 100, 0.05, 1),
          fill: false,
          text: textValue.slice(0, 200),
          fontSize: Math.round(clamp(Number(config.fontSize) || 24, 8, 140)),
          x: tpos.x,
          y: tpos.y
        };
        items.push(textItem);
        selectedId = textItem.id;
        suppressClickUntil = Date.now() + 120;
        render();
        post();
        return;
      }

      var drawTools = ['pen', 'marker', 'line', 'arrow', 'rect', 'ellipse', 'triangle', 'diamond', 'star', 'heart'];
      if (drawTools.indexOf(tool) === -1) return;
      e.preventDefault();
      e.stopPropagation();
      selectedId = null;
      var start = pctFromClient(e.clientX, e.clientY, rect);
      var baseColor = colorSafe(config.color);
      var baseOpacity = clamp((Number(config.opacity) || 100) / 100, 0.05, 1);
      var baseWidth = clamp(Number(config.strokeWidth) || 4, 1, 48);
      if (tool === 'marker') {
        baseWidth = clamp(baseWidth * 3, 8, 64);
        baseOpacity = clamp(baseOpacity * 0.38, 0.08, 0.6);
      }
      drag = {
        mode: 'draw',
        tool: tool,
        pointerId: e.pointerId,
        rect: rect,
        startClientX: e.clientX,
        startClientY: e.clientY,
        start: start,
        moved: false
      };
      if (tool === 'pen' || tool === 'marker') {
        draft = {
          id: newId(),
          kind: 'stroke',
          color: baseColor,
          strokeWidth: baseWidth,
          opacity: baseOpacity,
          fill: false,
          points: [[start.x, start.y]]
        };
      } else if (tool === 'line' || tool === 'arrow') {
        draft = {
          id: newId(),
          kind: tool,
          color: baseColor,
          strokeWidth: baseWidth,
          opacity: baseOpacity,
          fill: false,
          x1: start.x,
          y1: start.y,
          x2: start.x,
          y2: start.y,
          head: []
        };
      } else {
        draft = {
          id: newId(),
          kind: tool,
          color: baseColor,
          strokeWidth: baseWidth,
          opacity: baseOpacity,
          fill: Boolean(config.fill),
          x: start.x,
          y: start.y,
          width: 0,
          height: 0
        };
      }
      document.body.classList.add('sp-fd-drawing');
      try { layer.setPointerCapture(e.pointerId); } catch (err) {}
      render();
    });

    window.addEventListener('pointermove', function(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      var dxPx = e.clientX - drag.startClientX;
      var dyPx = e.clientY - drag.startClientY;
      if (!drag.moved) {
        if (dxPx * dxPx + dyPx * dyPx < 9) return;
        drag.moved = true;
      }
      e.preventDefault();
      if (drag.mode === 'move') {
        var item = findItem(drag.startItem.id);
        if (!item) return;
        var dx = (dxPx / Math.max(1, drag.rect.width)) * 100;
        var dy = (dyPx / Math.max(1, drag.rect.height)) * 100;
        applyMove(item, drag.startItem, dx, dy);
        render();
        return;
      }
      if (!draft) return;
      var current = pctFromClient(e.clientX, e.clientY, drag.rect);
      if (drag.tool === 'pen' || drag.tool === 'marker') {
        var pts = draft.points;
        var last = pts[pts.length - 1];
        if (Math.abs(current.x - last[0]) + Math.abs(current.y - last[1]) < 0.35) return;
        if (pts.length < 600) pts.push([current.x, current.y]);
      } else if (drag.tool === 'line' || drag.tool === 'arrow') {
        draft.x2 = current.x;
        draft.y2 = current.y;
        if (drag.tool === 'arrow') {
          draft.head = computeArrowHead(draft.x1, draft.y1, draft.x2, draft.y2, drag.rect, clamp((draft.strokeWidth || 4) * 3.4, 8, 28));
        }
      } else {
        draft.x = Math.min(drag.start.x, current.x);
        draft.y = Math.min(drag.start.y, current.y);
        draft.width = Math.abs(current.x - drag.start.x);
        draft.height = Math.abs(current.y - drag.start.y);
      }
      render();
    }, { passive: false });

    function finish(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      var info = drag;
      drag = null;
      try { surface.releasePointerCapture(e.pointerId); } catch (err) {}
      try { layer.releasePointerCapture(e.pointerId); } catch (err) {}
      document.body.classList.remove('sp-fd-drawing');
      if (e.type === 'pointercancel') {
        draft = null;
        render();
        return;
      }
      if (info.mode === 'move') {
        suppressClickUntil = Date.now() + 120;
        render();
        if (info.moved) post();
        return;
      }
      suppressClickUntil = Date.now() + 140;
      var tool = info.tool;
      var endPoint = pctFromClient(e.clientX, e.clientY, info.rect);
      if (tool === 'pen' || tool === 'marker') {
        if (draft) {
          if (!info.moved) {
            draft.points.push([clamp(info.start.x + 0.2, 0, 100), clamp(info.start.y + 0.2, 0, 100)]);
          }
          items.push(draft);
          draft = null;
          render();
          post();
        }
        return;
      }
      if (tool === 'line' || tool === 'arrow') {
        if (draft && info.moved) {
          items.push(draft);
          draft = null;
          render();
          post();
        } else {
          draft = null;
          render();
        }
        return;
      }
      if (draft) {
        if (!info.moved || draft.width < 1.2 || draft.height < 1.2) {
          var defaultW = tool === 'ellipse' ? 12 : 14;
          var defaultH = tool === 'ellipse' ? 12 : 11;
          draft.x = clamp(info.start.x - defaultW / 2, 0, 100 - defaultW);
          draft.y = clamp(info.start.y - defaultH / 2, 0, 100 - defaultH);
          draft.width = defaultW;
          draft.height = defaultH;
        }
        items.push(draft);
        draft = null;
        render();
        post();
      }
    }
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);

    surface.addEventListener('click', function(e) {
      var target = e.target;
      var isFdItem = target && target.closest ? !!target.closest('[data-fd-id]') : false;
      if (Date.now() < suppressClickUntil || isFdItem) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    window.addEventListener('keydown', function(e) {
      if (e.key !== 'Delete' && e.key !== 'Backspace' && e.key !== 'Escape') return;
      var target = e.target;
      var tag = target && target.tagName ? String(target.tagName).toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (target && target.isContentEditable)) return;
      if (e.key === 'Escape') {
        if (!selectedId) return;
        selectedId = null;
        render();
        return;
      }
      if (!selectedId) return;
      e.preventDefault();
      items = items.filter(function(it) { return it.id !== selectedId; });
      selectedId = null;
      render();
      post();
    });

    render();
  } catch (err) {}
})();</script>`;
}

function buildSvgDragScript(className: string): string {
  return `<script>(function(){
  try {
    var surface = document.querySelector(${JSON.stringify(`.${className}`)});
    if (!surface) return;
    var drag = null;
    var suppressClick = false;

    function clamp(v, min, max) { return Math.min(Math.max(v, min), max); }

    function toPercent(clientX, clientY, info) {
      var rect = info.rect;
      var width = Math.max(1, rect.width);
      var height = Math.max(1, rect.height);
      var cx = clientX - info.offsetX;
      var cy = clientY - info.offsetY;
      var minX = Math.min(info.halfW + 2, width / 2);
      var maxX = Math.max(width - info.halfW - 2, width / 2);
      var minY = Math.min(info.halfH + 2, height / 2);
      var maxY = Math.max(height - info.halfH - 2, height / 2);
      var px = clamp(cx - rect.left, minX, maxX);
      var py = clamp(cy - rect.top, minY, maxY);
      return {
        x: Math.round((px / width) * 10000) / 100,
        y: Math.round((py / height) * 10000) / 100
      };
    }

    function beginVisualDrag(info) {
      if (info.wrapper) return;
      info.rect = surface.getBoundingClientRect();
      info.prevTransform = surface.style.transform;
      info.prevTransition = surface.style.transition;
      surface.style.transform = 'none';
      surface.style.transition = 'none';
      surface.style.minWidth = info.rect.width + 'px';
      surface.style.minHeight = info.rect.height + 'px';
      var existing = info.icon.closest ? info.icon.closest('.sp-free-icon') : null;
      var wrapper;
      if (existing) {
        wrapper = existing;
        info.reusedWrapper = true;
        info.prevLeft = wrapper.style.left;
        info.prevTop = wrapper.style.top;
      } else {
        wrapper = document.createElement('span');
        if (info.icon.parentNode) info.icon.parentNode.removeChild(info.icon);
        wrapper.appendChild(info.icon);
        surface.appendChild(wrapper);
        info.reusedWrapper = false;
      }
      wrapper.className = 'sp-free-icon is-dragging';
      wrapper.style.left = info.x + '%';
      wrapper.style.top = info.y + '%';
      info.wrapper = wrapper;
      info.others = Array.prototype.slice.call(surface.querySelectorAll('.sp-icon')).filter(function(el) {
        return el !== info.icon;
      });
      info.others.forEach(function(el) { el.style.visibility = 'hidden'; });
      document.body.classList.add('sp-svg-dragging');
    }

    function restoreSurface(info) {
      surface.style.minWidth = '';
      surface.style.minHeight = '';
      surface.style.transform = info.prevTransform || '';
      surface.style.transition = info.prevTransition || '';
      document.body.classList.remove('sp-svg-dragging');
      if (info.wrapper) {
        if (info.reusedWrapper) {
          info.wrapper.className = 'sp-free-icon';
          info.wrapper.style.left = info.prevLeft || '';
          info.wrapper.style.top = info.prevTop || '';
        } else {
          var parent = info.originalParent;
          if (parent) {
            if (info.originalNextSibling && info.originalNextSibling.parentNode === parent) {
              parent.insertBefore(info.icon, info.originalNextSibling);
            } else {
              parent.appendChild(info.icon);
            }
          }
          if (info.wrapper.parentNode) info.wrapper.parentNode.removeChild(info.wrapper);
          info.wrapper = null;
        }
      }
      if (info.others) {
        info.others.forEach(function(el) { el.style.visibility = ''; });
      }
    }

    surface.addEventListener('pointerdown', function(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var target = e.target;
      var icon = target && target.closest ? target.closest('.sp-icon') : null;
      if (!icon || !surface.contains(icon)) return;
      var rect = surface.getBoundingClientRect();
      var iconRect = icon.getBoundingClientRect();
      drag = {
        icon: icon,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        rect: rect,
        halfW: Math.max(8, iconRect.width / 2),
        halfH: Math.max(8, iconRect.height / 2),
        offsetX: e.clientX - (iconRect.left + iconRect.width / 2),
        offsetY: e.clientY - (iconRect.top + iconRect.height / 2),
        originalParent: icon.parentNode,
        originalNextSibling: icon.nextSibling,
        reusedWrapper: false,
        prevLeft: '',
        prevTop: '',
        moved: false,
        x: 0,
        y: 0,
        wrapper: null,
        others: []
      };
      try { icon.setPointerCapture(e.pointerId); } catch (err) {}
    });

    window.addEventListener('pointermove', function(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      if (!drag.moved) {
        var dx = e.clientX - drag.startX;
        var dy = e.clientY - drag.startY;
        if (Math.sqrt(dx * dx + dy * dy) < 4) return;
        drag.moved = true;
      }
      e.preventDefault();
      var pos = toPercent(e.clientX, e.clientY, drag);
      drag.x = pos.x;
      drag.y = pos.y;
      if (!drag.wrapper) beginVisualDrag(drag);
      if (drag.wrapper) {
        drag.wrapper.style.left = pos.x + '%';
        drag.wrapper.style.top = pos.y + '%';
      }
    }, { passive: false });

    function finish(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      var info = drag;
      drag = null;
      try { info.icon.releasePointerCapture(e.pointerId); } catch (err) {}
      if (e.type !== 'pointercancel' && info.moved && info.wrapper) {
        suppressClick = true;
        window.setTimeout(function() { suppressClick = false; }, 90);
        window.parent.postMessage({
          source: 'graft-preview',
          type: 'graft-svg-position',
          svgX: info.x,
          svgY: info.y
        }, '*');
      } else if (info.wrapper) {
        restoreSurface(info);
      }
    }
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);

    window.addEventListener('click', function(e) {
      if (!suppressClick) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  } catch (err) {}
})();</script>`;
}

/**
 * Builds an instant, zero-external-dependency HTML preview document for the
 * sandboxed iframe. Always renders cleanly offline and inside hermetic sandboxes.
 */
export function buildPreviewDocument(
  comp: SpecimenComponentDef,
  state: CustomizerState,
  theme: ThemeDefinition,
  backdrop: StageBackdrop
): string {
  const parts = buildComponentParts(comp, state);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    html, body {
      margin: 0;
      padding: 0;
      min-height: 100%;
    }
    body {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 28px;
      box-sizing: border-box;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
      ${getBackdropCss(backdrop, theme)}
    }
${parts.css}
    .sp-drag-enabled .sp-icon,
    .sp-drag-enabled .sp-free-icon,
    .sp-drag-enabled .sp-corner-icon { cursor: grab; touch-action: none; }
    .sp-drag-enabled .sp-free-icon,
    .sp-drag-enabled .sp-corner-icon { pointer-events: auto; }
    .sp-drag-enabled .sp-free-icon.is-dragging,
    .sp-drag-enabled .sp-free-icon.is-dragging .sp-icon { cursor: grabbing; }
    .sp-drag-enabled .sp-free-icon.is-dragging {
      outline: 1.5px dashed ${state.accentColor};
      outline-offset: 4px;
      border-radius: 6px;
    }
    body.sp-svg-dragging,
    body.sp-svg-dragging * { user-select: none !important; }
    body.sp-fd-drawing,
    body.sp-fd-drawing * { user-select: none !important; }
    .sp-drag-enabled .sp-freedraw { pointer-events: none; }
    .sp-drag-enabled .sp-freedraw svg { pointer-events: none; }
    .sp-drag-enabled .sp-freedraw [data-fd-id] { pointer-events: none; }
    .sp-drag-enabled .sp-freedraw.sp-fd-draw {
      pointer-events: auto;
      cursor: crosshair;
      touch-action: none;
    }
    .sp-drag-enabled .sp-freedraw.sp-fd-select [data-fd-id],
    .sp-drag-enabled .sp-freedraw.sp-fd-erase [data-fd-id] { pointer-events: all; }
    .sp-drag-enabled .sp-freedraw.sp-fd-select [data-fd-id] { cursor: move; }
    .sp-drag-enabled .sp-freedraw.sp-fd-erase [data-fd-id] { cursor: not-allowed; }
    .sp-drag-enabled .sp-freedraw.sp-fd-select .sp-fd-text,
    .sp-drag-enabled .sp-freedraw.sp-fd-erase .sp-fd-text { cursor: pointer; }
    .sp-fd-selection {
      fill: none;
      stroke: ${state.accentColor};
      stroke-width: 1.25;
      stroke-dasharray: 4 3;
      vector-effect: non-scaling-stroke;
      pointer-events: none;
    }
  </style>
</head>
<body class="sp-drag-enabled">
${parts.html}
${parts.js ? `<script>(function(){try{${parts.js}}catch(e){}})();</script>` : ''}${buildSvgDragScript(parts.className)}${buildFreeDrawScript(parts.className, state)}
</body>
</html>`;
}

/**
 * Renders user-edited code directly from the Live Code Editor inside the sandbox.
 * Supports full HTML docs, HTML+style+script fragments, or framework snippets
 * by stripping framework wrappers cleanly.
 */
export function buildRawPreviewDocument(
  rawCode: string,
  theme: ThemeDefinition,
  backdrop: StageBackdrop
): string {
  const trimmed = rawCode.trim();
  if (/<!doctype html/i.test(trimmed) || /<html[\s>]/i.test(trimmed)) {
    return trimmed;
  }

  // Strip Vue/Svelte <script setup> wrappers if user edits SFC directly
  let fragment = trimmed
    .replace(/<script\s+setup[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?template>/gi, '')
    .replace(/<style\s+scoped>/gi, '<style>');

  // Simple fallback render for React JSX edits
  if (/export\s+function\s+\w+/.test(fragment) && /return\s*\(/.test(fragment)) {
    const match = fragment.match(/return\s*\(\s*<>([\s\S]*)<\/>\s*\)/);
    if (match) {
      fragment = match[1]
        .replace(/className=/g, 'class=')
        .replace(/<style>\{\`([\s\S]*?)\`\}<\/style>/g, '<style>$1</style>');
    }
  }

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    html, body { margin: 0; padding: 0; min-height: 100%; }
    body {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 28px;
      box-sizing: border-box;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
      ${getBackdropCss(backdrop, theme)}
    }
  </style>
</head>
<body>
${fragment}
</body>
</html>`;
}
