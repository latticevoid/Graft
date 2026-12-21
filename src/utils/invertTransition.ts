import { flushSync } from 'react-dom';

let invertTransitionRunning = false;

/**
 * Runs a theme/color inversion update with a circular view-transition reveal
 * anchored on the clicked control. Falls back to a direct update when the
 * View Transitions API is unavailable or reduced motion is requested.
 */
export function animateInvertReveal(
  origin: Element | null | undefined,
  update: () => void
): void {
  const doc = document;
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (
    typeof doc.startViewTransition !== 'function' ||
    reducedMotion ||
    invertTransitionRunning
  ) {
    flushSync(update);
    return;
  }

  const root = document.documentElement;
  const rect = origin?.getBoundingClientRect();
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  root.style.setProperty('--invert-origin-x', `${Math.round(x)}px`);
  root.style.setProperty('--invert-origin-y', `${Math.round(y)}px`);
  root.style.setProperty('--invert-reveal-radius', `${Math.ceil(radius)}px`);
  root.setAttribute('data-invert-transition', 'true');

  const cleanup = () => {
    root.removeAttribute('data-invert-transition');
    root.style.removeProperty('--invert-origin-x');
    root.style.removeProperty('--invert-origin-y');
    root.style.removeProperty('--invert-reveal-radius');
    invertTransitionRunning = false;
  };

  try {
    invertTransitionRunning = true;
    const transition = doc.startViewTransition(async () => {
      flushSync(update);
      // Let React's theme effect commit to the root before the new snapshot.
      await new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => resolve());
      });
    });
    transition.finished.then(cleanup, cleanup);
  } catch {
    cleanup();
    flushSync(update);
  }
}
