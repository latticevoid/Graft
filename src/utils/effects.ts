import { CSSProperties } from 'react';
import { CustomizerState, EffectId } from '../types/specimen';

export interface EffectMeta {
  id: Exclude<EffectId, 'none'>;
  name: string;
  note: string;
}

export const STACKABLE_EFFECTS: EffectMeta[] = [
  { id: 'lift', name: 'Hover Lift', note: 'Gentle Y-axis elevation on hover' },
  { id: 'glass', name: 'Glass Blur', note: 'Backdrop frosted surface blur' },
  { id: 'shimmer', name: 'Shimmer', note: 'Animated diagonal light sheen' },
  { id: 'glow', name: 'Accent Glow', note: 'Soft colored outer halo' },
  { id: 'tilt', name: 'Magnetic Tilt', note: 'Cursor-tracked 3D perspective' },
  { id: 'grain', name: 'Film Grain', note: 'Procedural SVG noise texture' },
  { id: 'pulse', name: 'Border Pulse', note: 'Subtle breathing accent outline' },
  { id: 'duotone', name: 'Crisp Tone', note: 'Heightened saturation & contrast' },
];

export const EFFECT_META_MAP: Record<Exclude<EffectId, 'none'>, EffectMeta> =
  STACKABLE_EFFECTS.reduce((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {} as Record<Exclude<EffectId, 'none'>, EffectMeta>);

/**
 * Returns the deduplicated ordered list of active stackable effects for a state.
 * Falls back to legacy single `state.effect` when `state.effects` is undefined.
 */
export function getActiveEffects(
  state: Pick<CustomizerState, 'effect' | 'effects'>
): Exclude<EffectId, 'none'>[] {
  const source = Array.isArray(state.effects)
    ? state.effects
    : state.effect && state.effect !== 'none'
    ? [state.effect]
    : [];

  const seen = new Set<Exclude<EffectId, 'none'>>();
  const result: Exclude<EffectId, 'none'>[] = [];
  for (const fx of source) {
    if (fx && fx !== 'none' && !seen.has(fx)) {
      seen.add(fx);
      result.push(fx);
    }
  }
  return result;
}

/**
 * Toggles an effect in a stacked list. Passing 'none' clears the entire stack.
 */
export function toggleEffect(
  current: EffectId[],
  id: EffectId
): Exclude<EffectId, 'none'>[] {
  const clean = getActiveEffects({ effect: 'none', effects: current });
  if (id === 'none') return [];
  if (clean.includes(id)) {
    return clean.filter((item) => item !== id);
  }
  return [...clean, id];
}

/**
 * Produces a concise human-readable summary of stacked effects.
 */
export function formatEffectsSummary(effects: EffectId[]): string {
  const clean = getActiveEffects({ effect: 'none', effects });
  if (clean.length === 0) return 'None';
  if (clean.length === 1) return EFFECT_META_MAP[clean[0]].name;
  if (clean.length === 2) {
    return `${EFFECT_META_MAP[clean[0]].name} + ${EFFECT_META_MAP[clean[1]].name}`;
  }
  return `${clean.length} effects stacked`;
}

/**
 * Computes inline CSS variables and class names so saved stacked effects
 * render identically and live directly on the homepage elements.
 */
export function getLiveEffectProps(state: CustomizerState): {
  className: string;
  style: CSSProperties;
  hasTilt: boolean;
  maxTiltDeg: number;
  activeEffects: Exclude<EffectId, 'none'>[];
} {
  const activeEffects = getActiveEffects(state);
  const t = Math.max(0.15, Math.min(1, (state.effectIntensity ?? 45) / 100));
  const classes: string[] = [];
  const style: Record<string, string | number> = {
    '--fx-accent': state.accentColor,
    '--fx-border': state.borderColor,
    '--fx-lift-y': `-${Math.round(2 + t * 5)}px`,
    '--fx-blur': `${Math.round(8 + t * 14)}px`,
    '--fx-shimmer-alpha': (0.14 + t * 0.28).toFixed(2),
    '--fx-shimmer-dur': `${(4.4 - t * 2).toFixed(2)}s`,
    '--fx-grain-opacity': (0.04 + t * 0.13).toFixed(3),
    '--fx-pulse-dur': `${(3.4 - t * 1.4).toFixed(2)}s`,
    '--fx-filter': `saturate(${(0.75 + t * 0.45).toFixed(2)}) contrast(${(1.0 + t * 0.14).toFixed(2)})`,
  };

  if (state.stylePreset === 'glass' || activeEffects.includes('glass')) {
    classes.push('live-fx-glass');
  }
  if (activeEffects.includes('lift')) classes.push('live-fx-lift');
  if (activeEffects.includes('shimmer')) classes.push('live-fx-shimmer');
  if (activeEffects.includes('grain')) classes.push('live-fx-grain');
  if (activeEffects.includes('pulse')) classes.push('live-fx-pulse');
  if (activeEffects.includes('duotone')) classes.push('live-fx-duotone');
  const hasTilt = activeEffects.includes('tilt');
  if (hasTilt) classes.push('live-fx-tilt');

  return {
    className: classes.join(' '),
    style: style as CSSProperties,
    hasTilt,
    maxTiltDeg: Math.round(4 + t * 10),
    activeEffects,
  };
}
