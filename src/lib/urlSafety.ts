/**
 * URL, protocol, and tracking-token sanitization helpers to prevent XSS
 * (javascript:/data:/vbscript: URIs) and malformed configuration injection.
 */

const SAFE_RELATIVE_PATH_RE = /^\/(?!\/)/;

export function sanitizeHref(
  rawUrl?: string | null,
  options: { allowMailto?: boolean; allowTel?: boolean } = {}
): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return '';

  // Reject control characters and whitespace-obfuscated protocols
  // eslint-disable-next-line no-control-regex
  const cleaned = trimmed.replace(/[\u0000-\u001F\u007F]/g, '');
  if (!cleaned) return '';

  if (SAFE_RELATIVE_PATH_RE.test(cleaned)) {
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned, 'https://placeholder.invalid');
    const protocol = parsed.protocol.toLowerCase();

    if (protocol === 'https:' || protocol === 'http:') {
      return cleaned;
    }
    if (options.allowMailto && protocol === 'mailto:') {
      return cleaned;
    }
    if (options.allowTel && protocol === 'tel:') {
      return cleaned;
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeImageUrl(rawUrl?: string | null): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return '';

  // eslint-disable-next-line no-control-regex
  const cleaned = trimmed.replace(/[\u0000-\u001F\u007F]/g, '');
  if (!cleaned) return '';

  if (SAFE_RELATIVE_PATH_RE.test(cleaned)) {
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned, 'https://placeholder.invalid');
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === 'https:' || protocol === 'http:') {
      return cleaned;
    }
    return '';
  } catch {
    return '';
  }
}

const DANGEROUS_MARKUP_RE =
  /<\s*\/?\s*(script|iframe|object|embed|svg|style)\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|on(?:error|load|click|focus|mouseover|mouseenter)\s*=/i;

export function containsDangerousMarkup(value?: string | null): boolean {
  if (typeof value !== 'string' || !value) return false;
  return DANGEROUS_MARKUP_RE.test(value);
}

export function sanitizePlainText(value?: string | null): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<\s*\/?\s*(script|iframe|object|embed|svg|style)\b[^>]*>/gi, '')
    .replace(/(javascript|vbscript)\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .replace(/on(?:error|load|click|focus|mouseover|mouseenter)\s*=/gi, '');
}

