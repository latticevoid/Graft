export type ThemeId =
  | 'paper'
  | 'carbon'
  | 'botanical'
  | 'blueprint'
  | 'ochre'
  | 'midnight';

export type ComponentCategory =
  | 'Essentials'
  | 'Navigation'
  | 'Interactive'
  | 'Niche';

export type CodeFormat =
  | 'tailwind'
  | 'vanilla'
  | 'html'
  | 'react'
  | 'vue'
  | 'svelte';

export type StylePreset =
  | 'flat'
  | 'elevated'
  | 'glass'
  | 'outline'
  | 'brutalist';

export type EffectId =
  | 'none'
  | 'lift'
  | 'glass'
  | 'shimmer'
  | 'glow'
  | 'tilt'
  | 'grain'
  | 'pulse'
  | 'duotone';

export type SurfaceMode = 'solid' | 'linear' | 'radial';

export type PaddingScale = 'compact' | 'balanced' | 'spacious';

export type ShadowDepth = 'none' | 'hairline' | 'soft' | 'hard';

export type FontChoice = 'sans' | 'serif' | 'display' | 'mono';

export type SvgPresetId =
  | 'none'
  | 'arrow'
  | 'spark'
  | 'layers'
  | 'compass'
  | 'terminal'
  | 'shield'
  | 'chart'
  | 'ticket'
  | 'globe'
  | 'custom';

export type SvgPosition = 'leading' | 'trailing' | 'corner' | 'free' | 'hidden';

export type FreeDrawTool =
  | 'select'
  | 'pen'
  | 'marker'
  | 'line'
  | 'arrow'
  | 'rect'
  | 'ellipse'
  | 'triangle'
  | 'diamond'
  | 'star'
  | 'heart'
  | 'text'
  | 'eraser';

export type FreeDrawItemKind =
  | 'stroke'
  | 'line'
  | 'arrow'
  | 'rect'
  | 'ellipse'
  | 'triangle'
  | 'diamond'
  | 'star'
  | 'heart'
  | 'text';

export interface FreeDrawItem {
  id: string;
  kind: FreeDrawItemKind;
  color: string;
  strokeWidth: number;
  /** 0.05–1 */
  opacity: number;
  fill: boolean;
  /** Freehand stroke points as [xPercent, yPercent]. */
  points?: Array<[number, number]>;
  /** Line and arrow endpoints as percentages. */
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  /** Arrowhead polygon points as percentages. */
  head?: Array<[number, number]>;
  /** Bounding box for shapes, or center anchor for text, as percentages. */
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  text?: string;
  fontSize?: number;
}

export type StageBackdrop = 'surface' | 'light' | 'dark' | 'grid' | 'checker';

export type ViewportFrame = 'desktop' | 'tablet' | 'mobile';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  mood: string;
  isDark: boolean;
  /** True when this is a derived, color-inverted runtime theme. */
  inverted?: boolean;
  displayFontLabel: string;
  bodyFontLabel: string;
  tokens: {
    bgCanvas: string;
    bgSurface: string;
    bgSubtle: string;
    bgInset: string;
    inkPrimary: string;
    inkSecondary: string;
    inkMuted: string;
    borderHairline: string;
    borderStrong: string;
    accent: string;
    accentHover: string;
    accentSoft: string;
    accentInk: string;
    fontDisplay: string;
    fontBody: string;
    fontMono: string;
    radiusPanel: string;
    radiusControl: string;
  };
}

export interface CustomizerState {
  surfaceMode: SurfaceMode;
  bgColor: string;
  gradientStart: string;
  gradientEnd: string;
  gradientAngle: number;
  textColor: string;
  mutedColor: string;
  borderColor: string;
  accentColor: string;
  accentInk: string;
  stylePreset: StylePreset;
  borderRadius: number;
  borderWidth: number;
  paddingScale: PaddingScale;
  shadowDepth: ShadowDepth;
  fontFamily: FontChoice;
  fontWeight: number;
  letterSpacing: number;
  fontScale: number;
  effect: EffectId;
  effects: EffectId[];
  effectIntensity: number;
  svgPreset: SvgPresetId;
  svgSize: number;
  svgStrokeWidth: number;
  svgColor: string;
  svgPosition: SvgPosition;
  /** Percentage coordinates (0–100) of the SVG center when svgPosition is 'free'. */
  svgX: number;
  svgY: number;
  customSvg: string;
  freeDrawItems: FreeDrawItem[];
  freeDrawTool: FreeDrawTool;
  freeDrawColor: string;
  freeDrawStrokeWidth: number;
  /** 20–100 */
  freeDrawOpacity: number;
  freeDrawFill: boolean;
  freeDrawFontSize: number;
  freeDrawText: string;
  label: string;
  title: string;
  description: string;
  ctaText: string;
  secondaryText: string;
  metricValue: string;
}

export interface SpecimenComponentDef {
  id: string;
  name: string;
  category: ComponentCategory;
  kind: string;
  summary: string;
  isNiche?: boolean;
  usesScript?: boolean;
  defaults: Partial<CustomizerState>;
  previewWidth: 'narrow' | 'medium' | 'wide';
}

export interface PaletteSwatch {
  id: string;
  name: string;
  bgColor: string;
  gradientStart: string;
  gradientEnd: string;
  textColor: string;
  mutedColor: string;
  borderColor: string;
  accentColor: string;
  accentInk: string;
}
