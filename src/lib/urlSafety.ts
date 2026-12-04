/**
 * URL, protocol, and tracking-token sanitization helpers to prevent XSS
 * (javascript:/data:/vbscript: URIs) and malformed configuration injection.
 */

const SAFE_RELATIVE_PATH_RE = /^\/(?!\/)/;
const HAS_EXPLICIT_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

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
    return cleaned.replace(/\s+/g, '%20');
  }

  if (!HAS_EXPLICIT_SCHEME_RE.test(cleaned)) {
    return '';
  }

  try {
    const parsed = new URL(cleaned);
    const protocol = parsed.protocol.toLowerCase();

    if (protocol === 'https:' || protocol === 'http:') {
      return parsed.hostname ? parsed.href : '';
    }
    if (options.allowMailto && protocol === 'mailto:') {
      return parsed.pathname ? cleaned.replace(/\s+/g, '') : '';
    }
    if (options.allowTel && protocol === 'tel:') {
      return parsed.pathname ? cleaned.replace(/\s+/g, '') : '';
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
    return cleaned.replace(/\s+/g, '%20');
  }

  if (!/^https?:\/\//i.test(cleaned)) {
    return '';
  }

  try {
    const parsed = new URL(cleaned);
    const protocol = parsed.protocol.toLowerCase();
    if ((protocol === 'https:' || protocol === 'http:') && parsed.hostname) {
      return parsed.href;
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

