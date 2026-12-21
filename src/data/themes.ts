import { PaletteSwatch, ThemeDefinition, ThemeId } from '../types/specimen';

export const THEMES: ThemeDefinition[] = [
  {
    id: 'paper',
    name: 'Paper & Ink',
    mood: 'Warm handmade paper with vermilion seal ink',
    isDark: false,
    displayFontLabel: 'Fraunces',
    bodyFontLabel: 'DM Sans',
    tokens: {
      bgCanvas: '#f2ede4',
      bgSurface: '#faf7f2',
      bgSubtle: '#e9e3d8',
      bgInset: '#dfd8cb',
      inkPrimary: '#18161c',
      inkSecondary: '#4a4640',
      inkMuted: '#6f6a61',
      borderHairline: 'rgba(24, 22, 28, 0.11)',
      borderStrong: 'rgba(24, 22, 28, 0.22)',
      accent: '#b5382a',
      accentHover: '#972d21',
      accentSoft: 'rgba(181, 56, 42, 0.09)',
      accentInk: '#fdfbf7',
      fontDisplay: '"Fraunces", Georgia, serif',
      fontBody: '"DM Sans", system-ui, -apple-system, sans-serif',
      fontMono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
      radiusPanel: '14px',
      radiusControl: '8px',
    },
  },
  {
    id: 'carbon',
    name: 'Carbon Studio',
    mood: 'Matte obsidian workbench with warm brass amber',
    isDark: true,
    displayFontLabel: 'Bricolage Grotesque',
    bodyFontLabel: 'DM Sans',
    tokens: {
      bgCanvas: '#101114',
      bgSurface: '#17191d',
      bgSubtle: '#1f2228',
      bgInset: '#272b33',
      inkPrimary: '#f4f4f6',
      inkSecondary: '#b9bcc6',
      inkMuted: '#8b8f9c',
      borderHairline: 'rgba(244, 244, 246, 0.11)',
      borderStrong: 'rgba(244, 244, 246, 0.24)',
      accent: '#e5a93c',
      accentHover: '#f0bc5e',
      accentSoft: 'rgba(229, 169, 60, 0.14)',
      accentInk: '#14120c',
      fontDisplay: '"Bricolage Grotesque", "DM Sans", sans-serif',
      fontBody: '"DM Sans", system-ui, -apple-system, sans-serif',
      fontMono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
      radiusPanel: '10px',
      radiusControl: '6px',
    },
  },
  {
    id: 'botanical',
    name: 'Botanical Slate',
    mood: 'Cool mineral mist paired with deep pine ink',
    isDark: false,
    displayFontLabel: 'Fraunces',
    bodyFontLabel: 'DM Sans',
    tokens: {
      bgCanvas: '#f3f6f4',
      bgSurface: '#fbfcfb',
      bgSubtle: '#e7ede9',
      bgInset: '#dae3dd',
      inkPrimary: '#14241e',
      inkSecondary: '#385148',
      inkMuted: '#5a7268',
      borderHairline: 'rgba(20, 36, 30, 0.12)',
      borderStrong: 'rgba(20, 36, 30, 0.24)',
      accent: '#145b48',
      accentHover: '#0e4637',
      accentSoft: 'rgba(20, 91, 72, 0.1)',
      accentInk: '#ffffff',
      fontDisplay: '"Fraunces", Georgia, serif',
      fontBody: '"DM Sans", system-ui, -apple-system, sans-serif',
      fontMono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
      radiusPanel: '14px',
      radiusControl: '8px',
    },
  },
  {
    id: 'blueprint',
    name: 'Blueprint',
    mood: 'Architectural drafting linen with cerulean rules',
    isDark: false,
    displayFontLabel: 'Bricolage Grotesque',
    bodyFontLabel: 'DM Sans',
    tokens: {
      bgCanvas: '#f1f4fa',
      bgSurface: '#ffffff',
      bgSubtle: '#e4eaf4',
      bgInset: '#d7e0ef',
      inkPrimary: '#10203a',
      inkSecondary: '#354c72',
      inkMuted: '#586e91',
      borderHairline: 'rgba(16, 32, 58, 0.13)',
      borderStrong: 'rgba(16, 32, 58, 0.28)',
      accent: '#1e4fb3',
      accentHover: '#173f92',
      accentSoft: 'rgba(30, 79, 179, 0.1)',
      accentInk: '#ffffff',
      fontDisplay: '"Bricolage Grotesque", "DM Sans", sans-serif',
      fontBody: '"DM Sans", system-ui, -apple-system, sans-serif',
      fontMono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
      radiusPanel: '4px',
      radiusControl: '4px',
    },
  },
  {
    id: 'ochre',
    name: 'Slate & Ochre',
    mood: 'Quiet parchment rag paper with antique brass',
    isDark: false,
    displayFontLabel: 'Fraunces',
    bodyFontLabel: 'DM Sans',
    tokens: {
      bgCanvas: '#f7f6f2',
      bgSurface: '#fdfcf9',
      bgSubtle: '#eeebe3',
      bgInset: '#e3dfd4',
      inkPrimary: '#1d1c19',
      inkSecondary: '#4e4b43',
      inkMuted: '#6f6a60',
      borderHairline: 'rgba(29, 28, 25, 0.12)',
      borderStrong: 'rgba(29, 28, 25, 0.25)',
      accent: '#8f5c0d',
      accentHover: '#734909',
      accentSoft: 'rgba(143, 92, 13, 0.1)',
      accentInk: '#ffffff',
      fontDisplay: '"Fraunces", Georgia, serif',
      fontBody: '"DM Sans", system-ui, -apple-system, sans-serif',
      fontMono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
      radiusPanel: '8px',
      radiusControl: '6px',
    },
  },
  {
    id: 'midnight',
    name: 'Midnight Ink',
    mood: 'Deep indigo-charcoal night desk with clear sky',
    isDark: true,
    displayFontLabel: 'Bricolage Grotesque',
    bodyFontLabel: 'DM Sans',
    tokens: {
      bgCanvas: '#0d121d',
      bgSurface: '#141b2b',
      bgSubtle: '#1b2438',
      bgInset: '#232f48',
      inkPrimary: '#edf1f8',
      inkSecondary: '#aeb8cc',
      inkMuted: '#7f8ca7',
      borderHairline: 'rgba(237, 241, 248, 0.11)',
      borderStrong: 'rgba(237, 241, 248, 0.24)',
      accent: '#6aa2f8',
      accentHover: '#8bb7fa',
      accentSoft: 'rgba(106, 162, 248, 0.14)',
      accentInk: '#0b111c',
      fontDisplay: '"Bricolage Grotesque", "DM Sans", sans-serif',
      fontBody: '"DM Sans", system-ui, -apple-system, sans-serif',
      fontMono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
      radiusPanel: '12px',
      radiusControl: '8px',
    },
  },
];

export const THEME_MAP: Record<ThemeId, ThemeDefinition> = THEMES.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<ThemeId, ThemeDefinition>
);

const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const RGB_COLOR_RE =
  /^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*([0-9.]+))?\s*\)$/i;

function toHexByte(value: number): string {
  return Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, '0');
}

/**
 * Inverts a CSS color value (hex or rgb/rgba) while keeping alpha intact.
 * Non-color strings (fonts, radii) are returned untouched.
 */
export function invertCssColor(value: string): string {
  const trimmed = value.trim();
  const hex = HEX_COLOR_RE.exec(trimmed);
  if (hex) {
    const raw = hex[1];
    const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return `#${toHexByte(255 - r)}${toHexByte(255 - g)}${toHexByte(255 - b)}`;
  }
  const rgb = RGB_COLOR_RE.exec(trimmed);
  if (rgb) {
    const r = 255 - Number(rgb[1]);
    const g = 255 - Number(rgb[2]);
    const b = 255 - Number(rgb[3]);
    if (rgb[4] !== undefined) {
      return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${rgb[4]})`;
    }
    return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
  }
  return value;
}

/** CSS custom-property names mapped to each theme token. */
export const THEME_COLOR_TOKEN_VARS: Array<{
  token: keyof ThemeDefinition['tokens'];
  cssVar: string;
}> = [
  { token: 'bgCanvas', cssVar: '--bg-canvas' },
  { token: 'bgSurface', cssVar: '--bg-surface' },
  { token: 'bgSubtle', cssVar: '--bg-subtle' },
  { token: 'bgInset', cssVar: '--bg-inset' },
  { token: 'inkPrimary', cssVar: '--ink-primary' },
  { token: 'inkSecondary', cssVar: '--ink-secondary' },
  { token: 'inkMuted', cssVar: '--ink-muted' },
  { token: 'borderHairline', cssVar: '--border-hairline' },
  { token: 'borderStrong', cssVar: '--border-strong' },
  { token: 'accent', cssVar: '--accent' },
  { token: 'accentHover', cssVar: '--accent-hover' },
  { token: 'accentSoft', cssVar: '--accent-soft' },
  { token: 'accentInk', cssVar: '--accent-ink' },
];

export function invertThemeTokens(
  tokens: ThemeDefinition['tokens']
): ThemeDefinition['tokens'] {
  const next = { ...tokens };
  for (const { token } of THEME_COLOR_TOKEN_VARS) {
    const key = token as keyof ThemeDefinition['tokens'];
    const current = next[key];
    if (typeof current === 'string') {
      (next as Record<string, string>)[key] = invertCssColor(current);
    }
  }
  return next;
}

/** Returns the theme with its palette inverted when `inverted` is true. */
export function withThemeInversion(
  theme: ThemeDefinition,
  inverted: boolean
): ThemeDefinition {
  if (!inverted) return theme;
  return {
    ...theme,
    isDark: !theme.isDark,
    inverted: true,
    tokens: invertThemeTokens(theme.tokens),
  };
}

/** Writes every palette token to the given element as CSS custom properties. */
export function applyThemeTokensToElement(
  element: HTMLElement,
  tokens: ThemeDefinition['tokens']
): void {
  for (const { token, cssVar } of THEME_COLOR_TOKEN_VARS) {
    element.style.setProperty(cssVar, tokens[token]);
  }
}

/** Clears any inline palette overrides so the stylesheet tokens take over. */
export function clearInlineThemeTokens(element: HTMLElement): void {
  for (const { cssVar } of THEME_COLOR_TOKEN_VARS) {
    element.style.removeProperty(cssVar);
  }
}

export const PALETTE_SWATCHES: PaletteSwatch[] = [
  {
    id: 'ivory-cobalt',
    name: 'Cobalt Paper',
    bgColor: '#ffffff',
    gradientStart: '#f8fafc',
    gradientEnd: '#e8eefb',
    textColor: '#141821',
    mutedColor: '#5c6678',
    borderColor: '#d4dce8',
    accentColor: '#1d4ed8',
    accentInk: '#ffffff',
  },
  {
    id: 'obsidian-amber',
    name: 'Obsidian Brass',
    bgColor: '#16181d',
    gradientStart: '#1f232c',
    gradientEnd: '#101216',
    textColor: '#f5f5f7',
    mutedColor: '#9ea5b3',
    borderColor: '#2f3542',
    accentColor: '#e5a93c',
    accentInk: '#14120c',
  },
  {
    id: 'forest-mist',
    name: 'Pine Linen',
    bgColor: '#f6f9f7',
    gradientStart: '#eef5f1',
    gradientEnd: '#dce9e2',
    textColor: '#13261f',
    mutedColor: '#4c675d',
    borderColor: '#c3d5cb',
    accentColor: '#145b48',
    accentInk: '#ffffff',
  },
  {
    id: 'deep-sea',
    name: 'Harbor Navy',
    bgColor: '#0f1c2e',
    gradientStart: '#162b46',
    gradientEnd: '#0b1524',
    textColor: '#edf3fa',
    mutedColor: '#94adc9',
    borderColor: '#243c5c',
    accentColor: '#58a6ff',
    accentInk: '#091320',
  },
  {
    id: 'oxide-cream',
    name: 'Burgundy Press',
    bgColor: '#faf7f6',
    gradientStart: '#fbf5f4',
    gradientEnd: '#efe1df',
    textColor: '#231618',
    mutedColor: '#6d5559',
    borderColor: '#dcc8c6',
    accentColor: '#7f1d2d',
    accentInk: '#ffffff',
  },
  {
    id: 'monochrome',
    name: 'Stark Ink',
    bgColor: '#ffffff',
    gradientStart: '#f5f5f5',
    gradientEnd: '#e5e5e5',
    textColor: '#0a0a0a',
    mutedColor: '#525252',
    borderColor: '#171717',
    accentColor: '#0a0a0a',
    accentInk: '#ffffff',
  },
];
