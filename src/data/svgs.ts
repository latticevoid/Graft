import { SvgPresetId } from '../types/specimen';

export interface SvgPreset {
  id: SvgPresetId;
  name: string;
  body: string;
}

export const SVG_PRESETS: SvgPreset[] = [
  { id: 'none', name: 'None', body: '' },
  {
    id: 'arrow',
    name: 'Arrow',
    body: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  },
  {
    id: 'spark',
    name: 'Crosshair',
    body: '<path d="M12 3v4"/><path d="M12 17v4"/><path d="M3 12h4"/><path d="M17 12h4"/><circle cx="12" cy="12" r="3"/>',
  },
  {
    id: 'layers',
    name: 'Layers',
    body: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/>',
  },
  {
    id: 'compass',
    name: 'Compass',
    body: '<circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  },
  {
    id: 'terminal',
    name: 'Terminal',
    body: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
  },
  {
    id: 'shield',
    name: 'Shield',
    body: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  },
  {
    id: 'chart',
    name: 'Bars',
    body: '<line x1="6" y1="20" x2="6" y2="14"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="18" y1="20" x2="18" y2="10"/>',
  },
  {
    id: 'ticket',
    name: 'Ticket',
    body: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
  },
  {
    id: 'globe',
    name: 'Globe',
    body: '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M12 3a13 13 0 0 1 0 18"/><path d="M12 3a13 13 0 0 0 0 18"/>',
  },
];

export const SVG_PRESET_MAP: Record<string, SvgPreset> = SVG_PRESETS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, SvgPreset>
);

export const DEFAULT_CUSTOM_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
  <rect x="3" y="3" width="7" height="7" rx="1"/>
  <rect x="14" y="3" width="7" height="7" rx="1"/>
  <rect x="14" y="14" width="7" height="7" rx="1"/>
  <path d="M3 17.5a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0"/>
</svg>`;
