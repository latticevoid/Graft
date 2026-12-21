import { ThemeDefinition } from '../types/specimen';
import { getGraftLogoSvg } from '../components/GraftLogo';

export type SiteKitTab = 'theme-css' | 'tailwind-theme' | 'page-shell' | 'typography' | 'logo-svg';

export function buildThemeCssSnippet(theme: ThemeDefinition): string {
  const t = theme.tokens;
  return `/* Graft Theme — ${theme.name}${theme.inverted ? ' (Inverted)' : ''}
 * ${theme.mood}
 * Drop this directly into your global CSS file.
 */
:root {
  --bg-canvas: ${t.bgCanvas};
  --bg-surface: ${t.bgSurface};
  --bg-subtle: ${t.bgSubtle};
  --bg-inset: ${t.bgInset};

  --ink-primary: ${t.inkPrimary};
  --ink-secondary: ${t.inkSecondary};
  --ink-muted: ${t.inkMuted};

  --border-hairline: ${t.borderHairline};
  --border-strong: ${t.borderStrong};

  --accent: ${t.accent};
  --accent-hover: ${t.accentHover};
  --accent-soft: ${t.accentSoft};
  --accent-ink: ${t.accentInk};

  --font-display: ${t.fontDisplay};
  --font-body: ${t.fontBody};
  --font-mono: ${t.fontMono};

  --radius-panel: ${t.radiusPanel};
  --radius-control: ${t.radiusControl};
}

body {
  margin: 0;
  background-color: var(--bg-canvas);
  color: var(--ink-primary);
  font-family: var(--font-body);
  -webkit-font-smoothing: antialiased;
}`;
}

export function buildTailwindThemeSnippet(theme: ThemeDefinition): string {
  const t = theme.tokens;
  return `/* Tailwind CSS v4 — @theme tokens for "${theme.name}"${theme.inverted ? ' (Inverted)' : ''} */
@import "tailwindcss";

@theme {
  --color-canvas: ${t.bgCanvas};
  --color-surface: ${t.bgSurface};
  --color-subtle: ${t.bgSubtle};
  --color-inset: ${t.bgInset};

  --color-ink: ${t.inkPrimary};
  --color-ink-secondary: ${t.inkSecondary};
  --color-ink-muted: ${t.inkMuted};

  --color-accent: ${t.accent};
  --color-accent-hover: ${t.accentHover};
  --color-accent-ink: ${t.accentInk};

  --font-display: ${t.fontDisplay};
  --font-body: ${t.fontBody};
  --font-mono: ${t.fontMono};

  --radius-panel: ${t.radiusPanel};
  --radius-control: ${t.radiusControl};
}`;
}

export function buildEditorialShellSnippet(theme: ThemeDefinition): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Centered Editorial Layout — ${theme.name}</title>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,400;9..144,600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <style>
${buildThemeCssSnippet(theme)
  .split('\n')
  .map((line) => '    ' + line)
  .join('\n')}

    .site-header {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
      border-bottom: 1px solid var(--border-hairline);
    }
    .brand {
      font-family: var(--font-display);
      font-size: 1.25rem;
      font-weight: 600;
      letter-spacing: -0.02em;
      text-decoration: none;
      color: var(--ink-primary);
    }
    .nav {
      display: flex;
      gap: 24px;
      font-size: 0.9rem;
    }
    .nav a {
      color: var(--ink-secondary);
      text-decoration: none;
    }
    .nav a:hover {
      color: var(--ink-primary);
    }
    .cta {
      background: var(--accent);
      color: var(--accent-ink);
      border: 0;
      border-radius: var(--radius-control);
      padding: 9px 16px;
      font-size: 0.875rem;
      font-weight: 600;
      cursor: pointer;
    }
    .hero {
      max-width: 780px;
      margin: 88px auto 64px;
      padding: 0 24px;
      text-align: center;
    }
    .hero h1 {
      font-family: var(--font-display);
      font-size: clamp(2.4rem, 5vw, 4rem);
      line-height: 1.06;
      letter-spacing: -0.03em;
      margin: 0 0 20px;
      text-wrap: balance;
    }
    .hero p {
      font-size: 1.0625rem;
      line-height: 1.6;
      color: var(--ink-secondary);
      max-width: 56ch;
      margin: 0 auto;
    }
    .grid {
      max-width: 1200px;
      margin: 0 auto 96px;
      padding: 0 24px;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 24px;
    }
    .card {
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-panel);
      padding: 24px;
    }
  </style>
</head>
<body>
  <header class="site-header">
    <a href="#" class="brand">Graft</a>
    <nav class="nav">
      <a href="#catalog">Catalog</a>
      <a href="#themes">Themes</a>
      <a href="#guide">Guide</a>
    </nav>
    <button class="cta">Get Started</button>
  </header>

  <main>
    <section class="hero">
      <h1>Centered editorial layout, ready to adapt.</h1>
      <p>Clean hairline borders, readable serif and sans pairing, and semantic custom properties engineered for effortless re-theming.</p>
    </section>

    <section class="grid" id="catalog">
      <article class="card">
        <h3>Typography First</h3>
        <p style="color: var(--ink-secondary)">Balanced headlines and generous line height carry hierarchy before decoration.</p>
      </article>
      <article class="card">
        <h3>Zero Runtime Weight</h3>
        <p style="color: var(--ink-secondary)">Built strictly with semantic HTML and standard CSS custom properties.</p>
      </article>
      <article class="card">
        <h3>Instant Theme Swap</h3>
        <p style="color: var(--ink-secondary)">Override twelve variables in :root to repaint every surface and border.</p>
      </article>
    </section>
  </main>
</body>
</html>`;
}

export function buildTypographySnippet(theme: ThemeDefinition): string {
  return `<!-- Google Fonts Pairing for ${theme.name} -->
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=JetBrains+Mono:wght@400;500;600&display=swap"
  rel="stylesheet"
/>

/* CSS Utility Classes */
.font-display {
  font-family: ${theme.tokens.fontDisplay};
  letter-spacing: -0.025em;
  text-wrap: balance;
}
.font-body {
  font-family: ${theme.tokens.fontBody};
  line-height: 1.6;
}
.font-mono-tabular {
  font-family: ${theme.tokens.fontMono};
  font-variant-numeric: tabular-nums;
}`;
}

export function getSiteKitCode(tab: SiteKitTab, theme: ThemeDefinition): {
  code: string;
  filename: string;
  label: string;
} {
  switch (tab) {
    case 'theme-css':
      return {
        code: buildThemeCssSnippet(theme),
        filename: `graft-theme-${theme.id}${theme.inverted ? '-inverted' : ''}.css`,
        label: 'CSS Tokens',
      };
    case 'tailwind-theme':
      return {
        code: buildTailwindThemeSnippet(theme),
        filename: `graft-tailwind-${theme.id}${theme.inverted ? '-inverted' : ''}.css`,
        label: 'Tailwind @theme',
      };
    case 'page-shell':
      return {
        code: buildEditorialShellSnippet(theme),
        filename: `graft-layout-${theme.id}.html`,
        label: 'Page Shell HTML',
      };
    case 'typography':
      return {
        code: buildTypographySnippet(theme),
        filename: `graft-typography.html`,
        label: 'Typography',
      };
    case 'logo-svg':
      return {
        code: getGraftLogoSvg(theme.tokens.inkPrimary),
        filename: `graft-logo-${theme.id}.svg`,
        label: 'Logo SVG',
      };
  }
}
