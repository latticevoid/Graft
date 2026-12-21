export type GraftLogoVariant = 'ink' | 'accent' | 'inverted' | 'monochrome';

export interface GraftMarkProps {
  size?: number;
  variant?: GraftLogoVariant;
  className?: string;
  title?: string;
}

/**
 * Exact geometric reconstruction of the Graft "G" monogram:
 * - Outer radius 28, inner radius 11.75 centered at (32, 32)
 * - Upper-right radial cut at -45 degrees
 * - Horizontal crossbar flush with right outer circle tangent (x=32.5..60, y=26.5..33.2)
 * - Lower hook flat horizontal termination at y=38
 */
export const GRAFT_ARC_PATH =
  'M 51.8 12.2 A 28 28 0 1 0 59.35 38 H 42.1 A 11.75 11.75 0 1 1 40.31 23.69 Z';

export const GRAFT_BAR_RECT = {
  x: 32.5,
  y: 26.5,
  width: 27.5,
  height: 6.7,
} as const;

export function GraftMark({
  size = 28,
  variant = 'ink',
  className = '',
  title = 'Graft',
}: GraftMarkProps) {
  const fill =
    variant === 'accent'
      ? 'var(--accent)'
      : variant === 'inverted'
        ? '#faf7f2'
        : variant === 'monochrome'
          ? 'currentColor'
          : 'var(--ink-primary)';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <g fill={fill}>
        <path d={GRAFT_ARC_PATH} />
        <rect
          x={GRAFT_BAR_RECT.x}
          y={GRAFT_BAR_RECT.y}
          width={GRAFT_BAR_RECT.width}
          height={GRAFT_BAR_RECT.height}
        />
      </g>
    </svg>
  );
}

export function getGraftLogoSvg(fillColor = '#18161c'): string {
  return `<svg
  xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 64 64"
  width="64"
  height="64"
  role="img"
  aria-label="Graft logo mark"
>
  <title>Graft</title>
  <g fill="${fillColor}">
    <path d="${GRAFT_ARC_PATH}" />
    <rect x="${GRAFT_BAR_RECT.x}" y="${GRAFT_BAR_RECT.y}" width="${GRAFT_BAR_RECT.width}" height="${GRAFT_BAR_RECT.height}" />
  </g>
</svg>`;
}
