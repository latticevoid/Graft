import {
  FreeDrawItem,
  FreeDrawItemKind,
} from '../types/specimen';

const MAX_FREE_DRAW_ITEMS = 120;
const MAX_POINTS_PER_STROKE = 600;
const FALLBACK_COLOR = '#b5382a';

const VALID_KINDS: FreeDrawItemKind[] = [
  'stroke',
  'line',
  'arrow',
  'rect',
  'ellipse',
  'triangle',
  'diamond',
  'star',
  'heart',
  'text',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function finiteNumber(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return null;
  return n;
}

export function sanitizeFreeDrawColor(value: unknown, fallback = FALLBACK_COLOR): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`.toLowerCase();
  }
  return fallback;
}

function sanitizePoints(raw: unknown, maxPoints: number): Array<[number, number]> {
  if (!Array.isArray(raw)) return [];
  const points: Array<[number, number]> = [];
  for (const entry of raw) {
    if (points.length >= maxPoints) break;
    if (!Array.isArray(entry) || entry.length < 2) continue;
    const x = finiteNumber(entry[0]);
    const y = finiteNumber(entry[1]);
    if (x === null || y === null) continue;
    points.push([
      Math.round(Math.max(0, Math.min(100, x)) * 100) / 100,
      Math.round(Math.max(0, Math.min(100, y)) * 100) / 100,
    ]);
  }
  return points;
}

/**
 * Validates and normalizes free-draw items coming from persisted state,
 * parent messages, or user edits. Coordinates are clamped to 0–100% of the
 * component box and text/ids/colors are constrained to safe values.
 */
export function sanitizeFreeDrawItems(raw: unknown): FreeDrawItem[] {
  if (!Array.isArray(raw)) return [];
  const items: FreeDrawItem[] = [];
  const seenIds = new Set<string>();

  for (let index = 0; index < raw.length && items.length < MAX_FREE_DRAW_ITEMS; index += 1) {
    const entry = raw[index];
    if (!isRecord(entry)) continue;
    const rawKind = entry.kind;
    if (typeof rawKind !== 'string' || !VALID_KINDS.includes(rawKind as FreeDrawItemKind)) continue;
    const kind = rawKind as FreeDrawItemKind;

    let id =
      typeof entry.id === 'string'
        ? entry.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
        : '';
    if (!id || seenIds.has(id)) id = `fd-${index}-${Math.random().toString(36).slice(2, 7)}`;
    seenIds.add(id);

    const color = sanitizeFreeDrawColor(entry.color, FALLBACK_COLOR);
    const strokeWidth = Math.round(clampNumber(entry.strokeWidth, 1, 64, 4) * 100) / 100;
    const opacity =
      Math.round(clampNumber(entry.opacity, 0.05, 1, 1) * 1000) / 1000;
    const fill = Boolean(entry.fill);

    if (kind === 'stroke') {
      const points = sanitizePoints(entry.points, MAX_POINTS_PER_STROKE);
      if (points.length === 0) continue;
      items.push({ id, kind, color, strokeWidth, opacity, fill: false, points });
      continue;
    }

    if (kind === 'line' || kind === 'arrow') {
      const x1 = finiteNumber(entry.x1);
      const y1 = finiteNumber(entry.y1);
      const x2 = finiteNumber(entry.x2);
      const y2 = finiteNumber(entry.y2);
      if (x1 === null || y1 === null || x2 === null || y2 === null) continue;
      const head =
        kind === 'arrow' ? sanitizePoints(entry.head, 3) : [];
      items.push({
        id,
        kind,
        color,
        strokeWidth,
        opacity,
        fill: false,
        x1: Math.round(Math.max(0, Math.min(100, x1)) * 100) / 100,
        y1: Math.round(Math.max(0, Math.min(100, y1)) * 100) / 100,
        x2: Math.round(Math.max(0, Math.min(100, x2)) * 100) / 100,
        y2: Math.round(Math.max(0, Math.min(100, y2)) * 100) / 100,
        ...(kind === 'arrow' && head.length >= 3 ? { head: head.slice(0, 3) } : {}),
      });
      continue;
    }

    if (kind === 'text') {
      const rawText = typeof entry.text === 'string' ? entry.text : '';
      const text = rawText.replace(/\s+/g, ' ').trim().slice(0, 200) || 'Text';
      const x = finiteNumber(entry.x);
      const y = finiteNumber(entry.y);
      if (x === null || y === null) continue;
      items.push({
        id,
        kind,
        color,
        strokeWidth,
        opacity,
        fill: false,
        text,
        fontSize: Math.round(clampNumber(entry.fontSize, 8, 140, 24)),
        x: Math.round(Math.max(0, Math.min(100, x)) * 100) / 100,
        y: Math.round(Math.max(0, Math.min(100, y)) * 100) / 100,
      });
      continue;
    }

    // Closed shapes
    const rawW = Math.abs(clampNumber(entry.width, 0.5, 100, 12));
    const rawH = Math.abs(clampNumber(entry.height, 0.5, 100, 12));
    const rawX = clampNumber(entry.x, 0, 100, 0);
    const rawY = clampNumber(entry.y, 0, 100, 0);
    const width = Math.round(Math.min(rawW, 100) * 100) / 100;
    const height = Math.round(Math.min(rawH, 100) * 100) / 100;
    const x = Math.round(Math.max(0, Math.min(100 - width, rawX)) * 100) / 100;
    const y = Math.round(Math.max(0, Math.min(100 - height, rawY)) * 100) / 100;
    items.push({
      id,
      kind,
      color,
      strokeWidth,
      opacity,
      fill,
      x,
      y,
      width,
      height,
    });
  }

  return items;
}

export function createFreeDrawTextItem(options: {
  text: string;
  color: string;
  fontSize: number;
  opacityPercent: number;
}): FreeDrawItem {
  const text = options.text.replace(/\s+/g, ' ').trim().slice(0, 200) || 'Text';
  return {
    id: `fd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    kind: 'text',
    color: sanitizeFreeDrawColor(options.color, FALLBACK_COLOR),
    strokeWidth: 2,
    opacity: Math.round(clampNumber(options.opacityPercent / 100, 0.05, 1, 1) * 1000) / 1000,
    fill: false,
    text,
    fontSize: Math.round(clampNumber(options.fontSize, 8, 140, 24)),
    x: 50,
    y: 50,
  };
}

function fmt(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function escapeAttr(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeText(value: string): string {
  return escapeAttr(value).replace(/\{/g, '&#123;').replace(/\}/g, '&#125;');
}

function pointsAttr(points: Array<[number, number]>): string {
  return points.map(([x, y]) => `${fmt(x)},${fmt(y)}`).join(' ');
}

function trianglePath(x: number, y: number, w: number, h: number): string {
  return `M ${fmt(x + w / 2)} ${fmt(y)} L ${fmt(x + w)} ${fmt(y + h)} L ${fmt(x)} ${fmt(y + h)} Z`;
}

function diamondPath(x: number, y: number, w: number, h: number): string {
  return `M ${fmt(x + w / 2)} ${fmt(y)} L ${fmt(x + w)} ${fmt(y + h / 2)} L ${fmt(x + w / 2)} ${fmt(y + h)} L ${fmt(x)} ${fmt(y + h / 2)} Z`;
}

function starPath(x: number, y: number, w: number, h: number): string {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rx = w / 2;
  const ry = h / 2;
  const pts: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const scale = i % 2 === 0 ? 1 : 0.42;
    const px = cx + Math.cos(angle) * rx * scale;
    const py = cy + Math.sin(angle) * ry * scale;
    pts.push(`${i === 0 ? 'M' : 'L'} ${fmt(px)} ${fmt(py)}`);
  }
  return `${pts.join(' ')} Z`;
}

function heartPath(x: number, y: number, w: number, h: number): string {
  const cx = x + w / 2;
  return [
    `M ${fmt(cx)} ${fmt(y + h * 0.28)}`,
    `C ${fmt(cx - w * 0.08)} ${fmt(y + h * 0.02)} ${fmt(x)} ${fmt(y + h * 0.16)} ${fmt(x)} ${fmt(y + h * 0.42)}`,
    `C ${fmt(x)} ${fmt(y + h * 0.72)} ${fmt(cx)} ${fmt(y + h * 0.88)} ${fmt(cx)} ${fmt(y + h)}`,
    `C ${fmt(cx)} ${fmt(y + h * 0.88)} ${fmt(x + w)} ${fmt(y + h * 0.72)} ${fmt(x + w)} ${fmt(y + h * 0.42)}`,
    `C ${fmt(x + w)} ${fmt(y + h * 0.16)} ${fmt(cx + w * 0.08)} ${fmt(y + h * 0.02)} ${fmt(cx)} ${fmt(y + h * 0.28)} Z`,
  ].join(' ');
}

function shapePath(item: FreeDrawItem): string {
  const x = item.x ?? 0;
  const y = item.y ?? 0;
  const w = item.width ?? 12;
  const h = item.height ?? 12;
  switch (item.kind) {
    case 'triangle':
      return trianglePath(x, y, w, h);
    case 'diamond':
      return diamondPath(x, y, w, h);
    case 'star':
      return starPath(x, y, w, h);
    case 'heart':
      return heartPath(x, y, w, h);
    default:
      return '';
  }
}

function renderSvgItem(item: FreeDrawItem): string {
  const color = sanitizeFreeDrawColor(item.color);
  const strokeWidth = clampNumber(item.strokeWidth, 1, 64, 4);
  const opacity = clampNumber(item.opacity, 0.05, 1, 1);
  const strokeAttrs =
    `stroke="${color}" stroke-width="${fmt(strokeWidth)}" ` +
    `stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" opacity="${fmt(opacity)}"`;
  const idAttr = `data-fd-id="${escapeAttr(item.id)}"`;

  switch (item.kind) {
    case 'stroke': {
      const pts: Array<[number, number]> =
        item.points && item.points.length > 0 ? item.points : [[0, 0]];
      const first = pts[0];
      const normalized: Array<[number, number]> =
        pts.length === 1 ? [first, [first[0] + 0.1, first[1] + 0.1]] : pts;
      return `<polyline ${idAttr} points="${pointsAttr(normalized)}" fill="none" ${strokeAttrs} />`;
    }
    case 'line':
      return `<line ${idAttr} x1="${fmt(item.x1 ?? 0)}" y1="${fmt(item.y1 ?? 0)}" x2="${fmt(item.x2 ?? 0)}" y2="${fmt(item.y2 ?? 0)}" ${strokeAttrs} />`;
    case 'arrow': {
      const head = item.head && item.head.length >= 3 ? item.head.slice(0, 3) : [];
      const headMarkup = head.length
        ? `<polygon points="${pointsAttr(head)}" fill="${color}" />`
        : '';
      return `<g ${idAttr} opacity="${fmt(opacity)}"><line x1="${fmt(item.x1 ?? 0)}" y1="${fmt(item.y1 ?? 0)}" x2="${fmt(item.x2 ?? 0)}" y2="${fmt(item.y2 ?? 0)}" stroke="${color}" stroke-width="${fmt(strokeWidth)}" stroke-linecap="round" vector-effect="non-scaling-stroke" />${headMarkup}</g>`;
    }
    case 'rect': {
      const fill = item.fill ? color : 'none';
      const fillOpacity = item.fill ? ' fill-opacity="0.2"' : '';
      return `<rect ${idAttr} x="${fmt(item.x ?? 0)}" y="${fmt(item.y ?? 0)}" width="${fmt(item.width ?? 12)}" height="${fmt(item.height ?? 12)}" fill="${fill}"${fillOpacity} ${strokeAttrs} />`;
    }
    case 'ellipse': {
      const x = item.x ?? 0;
      const y = item.y ?? 0;
      const w = item.width ?? 12;
      const h = item.height ?? 12;
      const fill = item.fill ? color : 'none';
      const fillOpacity = item.fill ? ' fill-opacity="0.2"' : '';
      return `<ellipse ${idAttr} cx="${fmt(x + w / 2)}" cy="${fmt(y + h / 2)}" rx="${fmt(w / 2)}" ry="${fmt(h / 2)}" fill="${fill}"${fillOpacity} ${strokeAttrs} />`;
    }
    case 'triangle':
    case 'diamond':
    case 'star':
    case 'heart': {
      const fill = item.fill ? color : 'none';
      const fillOpacity = item.fill ? ' fill-opacity="0.2"' : '';
      return `<path ${idAttr} d="${shapePath(item)}" fill="${fill}"${fillOpacity} ${strokeAttrs} />`;
    }
    case 'text':
      return '';
  }
}

function renderTextItem(item: FreeDrawItem): string {
  const color = sanitizeFreeDrawColor(item.color);
  const opacity = clampNumber(item.opacity, 0.05, 1, 1);
  const fontSize = Math.round(clampNumber(item.fontSize, 8, 140, 24));
  const text = item.text && item.text.trim() ? item.text : 'Text';
  return `<span class="sp-fd-text" data-fd-id="${escapeAttr(item.id)}" style="position:absolute;left:${fmt(item.x ?? 50)}%;top:${fmt(item.y ?? 50)}%;transform:translate(-50%,-50%);color:${color};font-size:${fontSize}px;opacity:${fmt(opacity)};white-space:pre;line-height:1.15;font-weight:600;font-family:inherit;letter-spacing:normal;">${escapeText(text)}</span>`;
}

export function getFreeDrawInnerMarkup(items: FreeDrawItem[]): string {
  const safeItems = sanitizeFreeDrawItems(items);
  if (safeItems.length === 0) return '';
  const svgItems = safeItems
    .filter((item) => item.kind !== 'text')
    .map(renderSvgItem)
    .join('');
  const textItems = safeItems
    .filter((item) => item.kind === 'text')
    .map(renderTextItem)
    .join('');
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="display:block;width:100%;height:100%;overflow:visible">${svgItems}</svg>${textItems}`;
}

export function buildFreeDrawMarkup(items: FreeDrawItem[]): string {
  return `<span class="sp-freedraw" aria-hidden="true">${getFreeDrawInnerMarkup(items)}</span>`;
}
