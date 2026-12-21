/**
 * Computes a clamped 0..1 reading progress value for a scrollable document.
 */
export function computeScrollProgress(
  scrollY: number,
  scrollHeight: number,
  innerHeight: number
): number {
  const maxScroll = scrollHeight - innerHeight;
  if (!Number.isFinite(maxScroll) || maxScroll <= 0) return 0;
  const ratio = scrollY / maxScroll;
  if (!Number.isFinite(ratio)) return 0;
  return Math.max(0, Math.min(1, ratio));
}

/**
 * Formats a concise human-readable label for the tactile copy toast.
 */
export function formatCopyToast(subject: string, detail?: string): string {
  const cleanSubject = subject.trim();
  const cleanDetail = detail?.trim();
  return cleanDetail ? `${cleanSubject} · ${cleanDetail}` : cleanSubject;
}

/**
 * Copies text reliably using the Clipboard API with a hidden-textarea fallback
 * for sandboxed iframes or restricted permissions.
 */
export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy execCommand copy below
  }

  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
