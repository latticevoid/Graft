import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIMEN_COMPONENTS, buildDefaultState } from '../data/components';
import { THEMES, invertCssColor, withThemeInversion } from '../data/themes';
import {
  generateCode,
  buildPreviewDocument,
  buildRawPreviewDocument,
  getFormatExtension,
  getSurfaceBackground,
} from './codeGenerator';
import { sanitizeSvg, buildSvgMarkup } from './svgSanitizer';
import { getSiteKitCode } from './siteKit';
import { CodeFormat, FreeDrawItem } from '../types/specimen';
import { sanitizeFreeDrawItems } from './freeDraw';

const FORMATS: CodeFormat[] = ['tailwind', 'vanilla', 'html', 'react', 'vue', 'svelte'];
const defaultTheme = THEMES[0];

test('theme color inversion flips palette tokens and preserves alpha/non-color values', () => {
  assert.equal(invertCssColor('#f2ede4'), '#0d121b');
  assert.equal(invertCssColor('#fff'), '#000000');
  assert.equal(invertCssColor('rgba(24, 22, 28, 0.11)'), 'rgba(231, 233, 227, 0.11)');
  assert.equal(invertCssColor('"DM Sans", sans-serif'), '"DM Sans", sans-serif');

  const paper = THEMES[0];
  const inverted = withThemeInversion(paper, true);
  assert.equal(inverted.inverted, true);
  assert.equal(inverted.isDark, true);
  assert.equal(inverted.tokens.bgCanvas, invertCssColor(paper.tokens.bgCanvas));
  assert.equal(inverted.tokens.inkPrimary, invertCssColor(paper.tokens.inkPrimary));
  assert.equal(inverted.tokens.accent, invertCssColor(paper.tokens.accent));
  assert.equal(inverted.tokens.fontBody, paper.tokens.fontBody);
  assert.equal(withThemeInversion(paper, false), paper);
});

test('every component generates non-empty output across all 6 formats', () => {
  for (const comp of SPECIMEN_COMPONENTS) {
    const state = buildDefaultState(comp, defaultTheme);
    for (const fmt of FORMATS) {
      const code = generateCode(comp, state, fmt);
      assert.ok(code.length > 80, `${comp.id} (${fmt}) output unexpectedly short`);
      if (fmt === 'html') {
        assert.match(code, /<!doctype html>/i, `${comp.id} HTML should include doctype`);
      }
      if (fmt === 'react') {
        assert.match(code, /export function /, `${comp.id} React should export component`);
      }
      if (fmt === 'vue') {
        assert.match(code, /<template>/, `${comp.id} Vue should include <template>`);
      }
      if (fmt === 'svelte') {
        assert.match(code, /<style>/, `${comp.id} Svelte should include <style>`);
      }
    }
  }
});

test('surface gradient, effect, and SVG customizations appear in preview and code', () => {
  const comp = SPECIMEN_COMPONENTS[0];
  const state = {
    ...buildDefaultState(comp, defaultTheme),
    surfaceMode: 'linear' as const,
    gradientStart: '#112233',
    gradientEnd: '#445566',
    gradientAngle: 90,
    effect: 'grain' as const,
    effects: ['grain' as const],
    effectIntensity: 80,
    svgPreset: 'compass' as const,
    svgPosition: 'leading' as const,
    ctaText: 'Launch Now',
  };

  assert.equal(getSurfaceBackground(state), 'linear-gradient(90deg, #112233, #445566)');

  const vanilla = generateCode(comp, state, 'vanilla');
  assert.match(vanilla, /linear-gradient\(90deg, #112233, #445566\)/);
  assert.match(vanilla, /feTurbulence/);
  assert.match(vanilla, /Launch Now/);

  const preview = buildPreviewDocument(comp, state, defaultTheme, 'grid');
  assert.match(preview, /Launch Now/);
  assert.match(preview, /linear-gradient\(90deg, #112233, #445566\)/);
});

test('free-positioned SVG exports precise coordinates and preview drag script', () => {
  const comp = SPECIMEN_COMPONENTS.find((item) => item.id === 'magnetic-card')!;
  const state = {
    ...buildDefaultState(comp, defaultTheme),
    svgPreset: 'compass' as const,
    svgPosition: 'free' as const,
    svgX: 24.5,
    svgY: 71.25,
  };

  const vanilla = generateCode(comp, state, 'vanilla');
  assert.match(vanilla, /class="sp-free-icon"/);
  assert.match(vanilla, /left:24\.5%;top:71\.25%/);
  assert.match(vanilla, /transform: translate\(-50%, -50%\)/);

  const preview = buildPreviewDocument(comp, state, defaultTheme, 'grid');
  assert.match(preview, /class="sp-free-icon"/);
  assert.match(preview, /left:24\.5%;top:71\.25%/);
  assert.match(preview, /graft-svg-position/);
  assert.match(preview, /class="sp-drag-enabled"/);

  const clamped = generateCode(
    comp,
    { ...state, svgX: 140, svgY: -20 },
    'vanilla'
  );
  assert.match(clamped, /left:100%;top:0%/);
});

test('free SVG overlay is rendered on every component shell', () => {
  for (const comp of SPECIMEN_COMPONENTS) {
    const state = {
      ...buildDefaultState(comp, defaultTheme),
      svgPreset: 'compass' as const,
      svgPosition: 'free' as const,
      svgX: 33,
      svgY: 44,
    };
    const code = generateCode(comp, state, 'vanilla');
    assert.match(code, /class="sp-free-icon"/, `${comp.id} should render free SVG wrapper`);
  }
});

test('free draw items render in every component export format and preview script', () => {
  const comp = SPECIMEN_COMPONENTS.find((item) => item.id === 'magnetic-card')!;
  const items: FreeDrawItem[] = [
    {
      id: 'fd-stroke',
      kind: 'stroke',
      color: '#e03131',
      strokeWidth: 3,
      opacity: 0.9,
      fill: false,
      points: [
        [10, 20],
        [24, 35],
        [38, 18],
      ],
    },
    {
      id: 'fd-arrow',
      kind: 'arrow',
      color: '#1971c2',
      strokeWidth: 2,
      opacity: 1,
      fill: false,
      x1: 20,
      y1: 70,
      x2: 70,
      y2: 40,
      head: [
        [70, 40],
        [62, 43],
        [66, 50],
      ],
    },
    {
      id: 'fd-rect',
      kind: 'rect',
      color: '#2f9e44',
      strokeWidth: 2,
      opacity: 1,
      fill: true,
      x: 55,
      y: 55,
      width: 28,
      height: 22,
    },
    {
      id: 'fd-star',
      kind: 'star',
      color: '#f08c00',
      strokeWidth: 2,
      opacity: 1,
      fill: false,
      x: 40,
      y: 10,
      width: 18,
      height: 18,
    },
    {
      id: 'fd-text',
      kind: 'text',
      color: '#111827',
      strokeWidth: 2,
      opacity: 0.8,
      fill: false,
      text: 'Hand drawn <script>alert(1)</script>',
      fontSize: 22,
      x: 50,
      y: 85,
    },
  ];
  const state = {
    ...buildDefaultState(comp, defaultTheme),
    freeDrawItems: items,
    freeDrawTool: 'pen' as const,
    freeDrawColor: '#e03131',
    freeDrawStrokeWidth: 5,
  };

  for (const fmt of FORMATS) {
    const code = generateCode(comp, state, fmt);
    assert.match(code, /class(?:Name)?="sp-freedraw\b/, `${fmt} should render freedraw overlay`);
    if (fmt === 'tailwind') {
      assert.match(code, /sp-freedraw absolute inset-0 z-\[30\]/);
    } else {
      assert.match(code, /\.sp-freedraw\s*\{/, `${fmt} should include freedraw CSS`);
    }
    assert.match(code, /data-fd-id="fd-stroke"/, `${fmt} should include stroke item`);
    assert.match(code, /data-fd-id="fd-arrow"/, `${fmt} should include arrow item`);
    assert.match(code, /data-fd-id="fd-rect"/, `${fmt} should include rect item`);
    assert.match(code, /data-fd-id="fd-star"/, `${fmt} should include star item`);
    assert.match(code, /data-fd-id="fd-text"/, `${fmt} should include text item`);
    assert.doesNotMatch(code, /<script>alert\(1\)<\/script>/, `${fmt} must escape text content`);
    assert.match(code, /Hand drawn &lt;script&gt;alert\(1\)&lt;\/script&gt;/, `${fmt} text should be escaped`);
    if (fmt === 'react') {
      assert.match(code, /className="sp-freedraw"/);
      assert.match(code, /strokeWidth="3"/);
      assert.match(code, /style=\{\{ position: "absolute"/);
    }
  }

  const preview = buildPreviewDocument(comp, state, defaultTheme, 'grid');
  assert.match(preview, /class="sp-freedraw"/);
  assert.match(preview, /'sp-freedraw ' \+ modeClass\(\)/);
  assert.match(preview, /graft-freedraw-update/);
  assert.match(preview, /sp-fd-selection/);
  assert.match(preview, /"tool":"pen"/);
  assert.match(preview, /"color":"#e03131"/);
});

test('free draw overlay is rendered on every component shell', () => {
  for (const comp of SPECIMEN_COMPONENTS) {
    const state = {
      ...buildDefaultState(comp, defaultTheme),
      freeDrawItems: [
        {
          id: 'fd-dot',
          kind: 'ellipse' as const,
          color: '#e03131',
          strokeWidth: 3,
          opacity: 1,
          fill: false,
          x: 40,
          y: 40,
          width: 20,
          height: 20,
        },
      ],
    };
    for (const fmt of FORMATS) {
      const code = generateCode(comp, state, fmt);
      assert.match(code, /sp-freedraw\b/, `${comp.id} (${fmt}) should render freedraw overlay`);
      assert.match(code, /data-fd-id="fd-dot"/, `${comp.id} (${fmt}) should render freedraw item`);
    }
  }
});

test('free draw sanitizer clamps coordinates, strips unsafe values, and drops malformed items', () => {
  const dirty: unknown = [
    {
      id: 'keep<',
      kind: 'stroke',
      color: 'javascript:alert(1)',
      strokeWidth: 999,
      opacity: 5,
      points: [
        [-5, 120],
        ['20', '30'],
        ['bad', 2],
      ],
    },
    { id: 'drop-stroke', kind: 'stroke', points: [] },
    { id: 'bad-kind', kind: 'script' },
    {
      id: 'keep-rect',
      kind: 'rect',
      color: '#ABCDEF',
      x: 92,
      y: -10,
      width: 30,
      height: 20,
      fill: true,
    },
    {
      id: 'keep-text',
      kind: 'text',
      color: '#111111',
      text: '  hi\n there  ',
      x: 50,
      y: 50,
      fontSize: 500,
    },
  ];
  const safe = sanitizeFreeDrawItems(dirty);
  assert.equal(safe.length, 3);
  assert.equal(safe[0].id, 'keep');
  assert.equal(safe[0].color, '#b5382a');
  assert.equal(safe[0].strokeWidth, 64);
  assert.equal(safe[0].opacity, 1);
  assert.deepEqual(safe[0].points, [
    [0, 100],
    [20, 30],
  ]);
  assert.equal(safe[1].x, 70);
  assert.equal(safe[1].y, 0);
  assert.equal(safe[1].width, 30);
  assert.equal(safe[1].fill, true);
  assert.equal(safe[2].text, 'hi there');
  assert.equal(safe[2].fontSize, 140);

  const defaults = buildDefaultState(SPECIMEN_COMPONENTS[0], defaultTheme);
  assert.deepEqual(defaults.freeDrawItems, []);
  assert.equal(defaults.freeDrawTool, 'select');
  assert.equal(defaults.freeDrawColor, defaultTheme.tokens.accent);
});

test('sanitizeSvg strips scripts, event handlers, and javascript URLs', () => {
  const dirty = `<svg viewBox="0 0 24 24" onclick="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)"><circle cx="12" cy="12" r="5" onload="evil()"/></a></svg>`;
  const clean = sanitizeSvg(dirty);
  assert.doesNotMatch(clean, /<script/i);
  assert.doesNotMatch(clean, /onclick/i);
  assert.doesNotMatch(clean, /onload/i);
  assert.doesNotMatch(clean, /javascript:/i);
  assert.match(clean, /<circle/);

  const built = buildSvgMarkup({
    preset: 'custom',
    body: '',
    size: 20,
    strokeWidth: 2,
    color: '#1d4ed8',
    customSvg: dirty,
  });
  assert.match(built, /width="20"/);
  assert.doesNotMatch(built, /onclick/i);
});

test('raw live code editor preview handles standalone HTML and fragments safely', () => {
  const fullHtml = '<!doctype html><html><body><h1>Edited</h1></body></html>';
  assert.equal(buildRawPreviewDocument(fullHtml, defaultTheme, 'light'), fullHtml);

  const fragment = '<div class="demo">Hello Live Edit</div><style>.demo{color:red}</style>';
  const wrapped = buildRawPreviewDocument(fragment, defaultTheme, 'dark');
  assert.match(wrapped, /Hello Live Edit/);
  assert.match(wrapped, /background: #121317/);
});

test('all 6 themes export valid copyable site kit CSS and Tailwind @theme snippets', () => {
  for (const theme of THEMES) {
    const cssKit = getSiteKitCode('theme-css', theme);
    assert.match(cssKit.code, new RegExp(theme.tokens.accent.replace('#', '#')));
    assert.match(cssKit.filename, /\.css$/);

    const twKit = getSiteKitCode('tailwind-theme', theme);
    assert.match(twKit.code, /@theme/);

    const shellKit = getSiteKitCode('page-shell', theme);
    assert.match(shellKit.code, /<!doctype html>/i);
    assert.match(shellKit.code, /Graft/);
  }
});

test('getFormatExtension maps formats to accurate download extensions', () => {
  assert.equal(getFormatExtension('tailwind'), 'html');
  assert.equal(getFormatExtension('vanilla'), 'html');
  assert.equal(getFormatExtension('html'), 'html');
  assert.equal(getFormatExtension('react'), 'tsx');
  assert.equal(getFormatExtension('vue'), 'vue');
  assert.equal(getFormatExtension('svelte'), 'svelte');
});

test('Graft brand logo master SVGs and copyable site kit logo-svg export are valid and safe', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const files = ['logo-mark.svg', 'logo-mark-mono.svg', 'logo-mark-inverted.svg'];
  for (const file of files) {
    const svg = fs.readFileSync(path.resolve('public', file), 'utf8');
    assert.match(svg, /viewBox="0 0 64 64"/, `${file} should use square 64x64 viewBox`);
    assert.doesNotMatch(svg, /<script|on[a-z]+=/i, `${file} must not contain scripts or event handlers`);
  }

  const kit = getSiteKitCode('logo-svg', defaultTheme);
  assert.match(kit.filename, /^graft-logo-.*\.svg$/);
  assert.match(kit.code, /viewBox="0 0 64 64"/);
  assert.match(kit.code, /Graft/);
});

test('scroll progress and copy toast formatting helpers clamp and join cleanly', async () => {
  const { computeScrollProgress, formatCopyToast } = await import('./motion');
  assert.equal(computeScrollProgress(0, 1000, 900), 0);
  assert.equal(computeScrollProgress(50, 1000, 900), 0.5);
  assert.equal(computeScrollProgress(200, 1000, 900), 1);
  assert.equal(computeScrollProgress(100, 800, 900), 0);
  assert.equal(formatCopyToast('Copied Ticket', 'Tailwind CSS'), 'Copied Ticket · Tailwind CSS');
  assert.equal(formatCopyToast('Copied CSS'), 'Copied CSS');
});

test('effect stacking helpers toggle, deduplicate, clear, and summarize cleanly', async () => {
  const { getActiveEffects, toggleEffect, formatEffectsSummary } = await import('./effects');
  let stack = toggleEffect([], 'lift');
  assert.deepEqual(stack, ['lift']);
  stack = toggleEffect(stack, 'grain');
  stack = toggleEffect(stack, 'shimmer');
  assert.deepEqual(stack, ['lift', 'grain', 'shimmer']);
  assert.equal(formatEffectsSummary(stack), '3 effects stacked');
  stack = toggleEffect(stack, 'grain');
  assert.deepEqual(stack, ['lift', 'shimmer']);
  assert.equal(formatEffectsSummary(stack), 'Hover Lift + Shimmer');
  stack = toggleEffect(stack, 'none');
  assert.deepEqual(stack, []);
  assert.equal(formatEffectsSummary(stack), 'None');

  assert.deepEqual(
    getActiveEffects({ effect: 'glow', effects: undefined as unknown as [] }),
    ['glow']
  );
  assert.deepEqual(getActiveEffects({ effect: 'glow', effects: [] }), []);
});

test('stacking multiple effects emits every CSS rule and JS tilt handler without conflicts', () => {
  const comp = SPECIMEN_COMPONENTS[0];
  const state = {
    ...buildDefaultState(comp, defaultTheme),
    effect: 'lift' as const,
    effects: ['lift', 'glass', 'grain', 'glow', 'shimmer', 'tilt', 'pulse', 'duotone'] as const,
    effectIntensity: 70,
  };
  const mutableState = { ...state, effects: [...state.effects] };

  const vanilla = generateCode(comp, mutableState, 'vanilla');
  assert.match(vanilla, /backdrop-filter:\s*blur/);
  assert.match(vanilla, /translateY\(-/);
  assert.match(vanilla, /feTurbulence/);
  assert.match(vanilla, /sp-shimmer/);
  assert.match(vanilla, /sp-pulse-border/);
  assert.match(vanilla, /saturate\(/);
  assert.match(vanilla, /preserve-3d/);
  assert.match(vanilla, /pointermove/);

  const tw = generateCode(comp, mutableState, 'tailwind');
  assert.match(tw, /backdrop-blur-md/);
  assert.match(tw, /box-shadow:/);
  assert.match(tw, /Stacked effects:/);
});

