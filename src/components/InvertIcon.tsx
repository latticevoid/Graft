import { Contrast } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';

interface InvertIconProps {
  size?: number;
  active?: boolean;
}

/**
 * Contrast icon that plays a springy half-turn every time the inversion
 * state changes. Shared by every invert control across the site.
 */
export function InvertIcon({ size = 14, active = false }: InvertIconProps) {
  const [pulse, setPulse] = useState(0);
  const previousActive = useRef(active);

  useLayoutEffect(() => {
    if (previousActive.current === active) return;
    previousActive.current = active;
    setPulse((count) => count + 1);
  }, [active]);

  // Only animate after a real state change.
  return (
    <span
      key={pulse}
      className={`inline-flex shrink-0 ${pulse > 0 ? 'invert-icon-swap' : ''}`}
      data-active={active ? 'true' : 'false'}
      aria-hidden="true"
    >
      <Contrast size={size} />
    </span>
  );
}
