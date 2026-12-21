/**
 * Pure SVG sanitizer to strip executable tags, event handlers, and unsafe URLs
 * before injecting custom user SVG markup into live previews or exported code.
 */
export function sanitizeSvg(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';

  let cleaned = raw
    // Remove script, foreignObject, iframe, object, embed, style with expressions
    .replace(/<(script|foreignObject|iframe|object|embed|applet)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|foreignObject|iframe|object|embed|applet)\b[^>]*\/?>/gi, '')
    // Remove inline event handlers (onclick, onload, onerror, etc.)
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    // Neutralize javascript: and data:text/html URIs inside href / xlink:href
    .replace(/\b(xlink:href|href|src)\s*=\s*("|\')\s*(?:javascript:|data:text\/html)[\s\S]*?\2/gi, '$1=""');

  cleaned = cleaned.trim();
  if (!/<svg[\s>]/i.test(cleaned)) {
    return '';
  }
  return cleaned;
}

export function buildSvgMarkup(options: {
  preset: string;
  body: string;
  size: number;
  strokeWidth: number;
  color: string;
  customSvg: string;
  className?: string;
}): string {
  const { preset, body, size, strokeWidth, color, customSvg, className } = options;
  if (preset === 'none') return '';

  if (preset === 'custom') {
    const safe = sanitizeSvg(customSvg);
    if (!safe) return '';
    // Inject width/height/color cleanly onto root <svg> tag
    return safe.replace(/<svg\b([^>]*)>/i, (_match, attrs: string) => {
      const stripped = attrs
        .replace(/\bwidth\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
        .replace(/\bheight\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
        .replace(/\bstroke-width\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
        .trim();
      const cls = className ? ` class="${className}"` : '';
      return `<svg${cls} width="${size}" height="${size}" stroke-width="${strokeWidth}" style="color:${color};flex-shrink:0;display:block"${stripped ? ' ' + stripped : ''}>`;
    });
  }

  if (!body) return '';
  const cls = className ? ` class="${className}"` : '';
  return `<svg${cls} xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;display:block">${body}</svg>`;
}
