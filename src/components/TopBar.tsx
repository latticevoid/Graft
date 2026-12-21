import { Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { computeScrollProgress } from '../utils/motion';
import { GraftMark } from './GraftLogo';
import { InvertIcon } from './InvertIcon';

interface TopBarProps {
  isDark: boolean;
  isInverted: boolean;
  onToggleDark: () => void;
  onToggleInvert: () => void;
  onOpenEditor: () => void;
  onOpenSiteKit: () => void;
}

export function TopBar({
  isDark,
  isInverted,
  onToggleDark,
  onToggleInvert,
  onOpenEditor,
  onOpenSiteKit,
}: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      const progress = computeScrollProgress(
        window.scrollY,
        document.documentElement.scrollHeight,
        window.innerHeight
      );
      setScrollProgress(progress);
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const navItems = [
    { label: 'Showcase', href: '#essentials' },
    { label: 'Frameworks', href: '#frameworks' },
    { label: 'Themes', href: '#themes' },
  ];

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 88%, transparent)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-6">
        {/* Zone 1: Graft geometric G mark + serif wordmark */}
        <a
          href="#top"
          className="group/brand inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 tactile-press"
          style={{ color: 'var(--ink-primary)' }}
        >
          <GraftMark size={26} variant="ink" className="graft-brand-mark shrink-0" />
          <span className="font-display text-xl font-medium tracking-[-0.02em]">
            Graft
          </span>
        </a>

        {/* Zone 2: Clean single-line text links with editorial ink underline */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 text-sm md:flex"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="nav-ink-link whitespace-nowrap shrink-0 transition-colors hover:text-[var(--ink-primary)]"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {item.label}
            </a>
          ))}
          <button
            type="button"
            onClick={onOpenEditor}
            className="nav-ink-link whitespace-nowrap shrink-0 transition-colors hover:text-[var(--ink-primary)] cursor-pointer"
            style={{ color: 'var(--ink-secondary)' }}
          >
            Editor
          </button>
          <button
            type="button"
            onClick={onOpenSiteKit}
            className="nav-ink-link whitespace-nowrap shrink-0 transition-colors hover:text-[var(--ink-primary)] cursor-pointer"
            style={{ color: 'var(--ink-secondary)' }}
          >
            Site CSS
          </button>
        </nav>

        {/* Zone 3: Quiet theme mode + invert controls with icon morph */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleInvert}
            aria-label={isInverted ? 'Disable inverted theme colors' : 'Invert theme colors'}
            aria-pressed={isInverted}
            title={isInverted ? 'Turn off color inversion' : 'Invert theme colors'}
            className="tactile-press inline-flex h-9 w-9 items-center justify-center border cursor-pointer hover:border-[var(--border-strong)]"
            style={{
              borderColor: isInverted ? 'var(--accent)' : 'var(--border-hairline)',
              backgroundColor: isInverted ? 'var(--accent-soft)' : 'var(--bg-surface)',
              color: isInverted ? 'var(--accent)' : 'var(--ink-primary)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <InvertIcon size={15} active={isInverted} />
          </button>
          <button
            type="button"
            onClick={onToggleDark}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="tactile-press inline-flex h-9 w-9 items-center justify-center border cursor-pointer hover:border-[var(--border-strong)]"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--ink-primary)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <span key={isDark ? 'sun' : 'moon'} className="theme-icon-swap inline-flex">
              {isDark ? <Sun size={15} /> : <Moon size={15} />}
            </span>
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center md:hidden cursor-pointer"
            style={{
              color: 'var(--ink-primary)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t px-6 py-4 md:hidden"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={onToggleInvert}
              aria-pressed={isInverted}
              className="inline-flex items-center gap-2 py-1.5 text-left text-sm font-medium cursor-pointer"
              style={{ color: 'var(--ink-primary)' }}
            >
              <InvertIcon size={14} active={isInverted} />
              <span>{isInverted ? 'Turn off color inversion' : 'Invert theme colors'}</span>
            </button>
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-1.5 text-sm font-medium"
                style={{ color: 'var(--ink-primary)' }}
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenEditor();
              }}
              className="py-1.5 text-left text-sm font-medium cursor-pointer"
              style={{ color: 'var(--ink-primary)' }}
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenSiteKit();
              }}
              className="py-1.5 text-left text-sm font-medium cursor-pointer"
              style={{ color: 'var(--accent)' }}
            >
              Copy Site CSS
            </button>
          </div>
        </nav>
      )}

      {/* Razor-thin scroll-linked ink reading progress rule */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-[1.5px] w-full origin-left"
        style={{
          backgroundColor: 'var(--accent)',
          transform: `scaleX(${scrollProgress})`,
          opacity: scrollProgress > 0.005 ? 0.85 : 0,
          transition: 'opacity 180ms ease',
        }}
      />
    </header>
  );
}
