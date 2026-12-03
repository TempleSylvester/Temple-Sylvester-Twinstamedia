import type { IncomingMessage, ServerResponse } from 'node:http';

const ALLOWED_UPSTREAM_HOST_RE = /^[a-z0-9-]+\.(firebaseapp\.com|web\.app)$/i;
const SAFE_PROJECT_ID_RE = /^[a-z0-9-]+$/i;
const SAFE_PATH_RE = /^[a-zA-Z0-9._/-]*$/;

function cleanEnv(value: string | undefined): string {
  return typeof value === 'string'
    ? value
        .trim()
        .replace(/^["']|["']$/g, '')
        .replace(/^https?:\/\//i, '')
        .split('/')[0]
        .trim()
    : '';
}

function resolveUpstreamAuthHost(): string | null {
  const explicitTarget = cleanEnv(process.env.FIREBASE_PROXY_AUTH_TARGET);
  if (explicitTarget && ALLOWED_UPSTREAM_HOST_RE.test(explicitTarget)) {
    return explicitTarget.toLowerCase();
  }

  const configuredAuthDomain =
    cleanEnv(process.env.FIREBASE_AUTH_DOMAIN) || cleanEnv(process.env.VITE_FIREBASE_AUTH_DOMAIN);
  if (configuredAuthDomain && ALLOWED_UPSTREAM_HOST_RE.test(configuredAuthDomain)) {
    return configuredAuthDomain.toLowerCase();
  }

  const projectId =
    cleanEnv(process.env.FIREBASE_PROJECT_ID) || cleanEnv(process.env.VITE_FIREBASE_PROJECT_ID);
  if (projectId && SAFE_PROJECT_ID_RE.test(projectId)) {
    return `${projectId.toLowerCase()}.firebaseapp.com`;
  }

  return null;
}

async function readRawBody(req: IncomingMessage): Promise<Buffer | undefined> {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return undefined;
  }
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > 256 * 1024) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(buf);
  }
  return chunks.length > 0 ? Buffer.concat(chunks) : undefined;
}

function sendError(res: ServerResponse, statusCode: number, message: string): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify({ error: message }));
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const upstreamHost = resolveUpstreamAuthHost();
  if (!upstreamHost) {
    sendError(res, 501, 'Firebase authentication proxy is not configured.');
    return;
  }

  const method = (req.method || 'GET').toUpperCase();
  if (!['GET', 'HEAD', 'POST', 'OPTIONS'].includes(method)) {
    res.setHeader('Allow', 'GET, HEAD, POST, OPTIONS');
    sendError(res, 405, 'Method not allowed.');
    return;
  }

  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  const rawPrefix = (parsedUrl.searchParams.get('__prefix') || 'auth').toLowerCase().trim();
  if (rawPrefix !== 'auth' && rawPrefix !== 'firebase') {
    sendError(res, 400, 'Invalid authentication path prefix.');
    return;
  }

  const rawPath = (parsedUrl.searchParams.get('__path') || '').replace(/^\/+/, '');
  if (!SAFE_PATH_RE.test(rawPath) || rawPath.includes('..') || rawPath.includes('//')) {
    sendError(res, 400, 'Invalid authentication path.');
    return;
  }

  parsedUrl.searchParams.delete('__prefix');
  parsedUrl.searchParams.delete('__path');

  const queryString = parsedUrl.searchParams.toString();
  const targetUrl = `https://${upstreamHost}/__/${rawPrefix}/${rawPath}${
    queryString ? `?${queryString}` : ''
  }`;

  let body: Buffer | undefined;
  try {
    body = await readRawBody(req);
  } catch {
    sendError(res, 413, 'Request payload too large.');
    return;
  }

  const forwardHeaders: Record<string, string> = {};
  const passthroughHeaders = ['content-type', 'accept', 'accept-language', 'cookie', 'user-agent'];
  for (const name of passthroughHeaders) {
    const val = req.headers[name];
    if (typeof val === 'string' && val.trim()) {
      forwardHeaders[name] = val;
    } else if (Array.isArray(val) && val.length > 0) {
      forwardHeaders[name] = val.join('; ');
    }
  }

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(targetUrl, {
      method,
      headers: forwardHeaders,
      body: body ? new Uint8Array(body) : undefined,
      redirect: 'manual',
    });
  } catch {
    sendError(res, 502, 'Unable to reach Firebase authentication server.');
    return;
  }

  res.statusCode = upstreamRes.status;
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const responseHeaderNames = ['content-type', 'cache-control', 'location', 'pragma', 'expires'];
  for (const headerName of responseHeaderNames) {
    const val = upstreamRes.headers.get(headerName);
    if (val) {
      res.setHeader(headerName, val);
    }
  }

  const getSetCookie = (
    upstreamRes.headers as unknown as { getSetCookie?: () => string[] }
  ).getSetCookie;
  if (typeof getSetCookie === 'function') {
    const cookies = getSetCookie.call(upstreamRes.headers);
    if (cookies.length > 0) {
      res.setHeader('Set-Cookie', cookies);
    }
  } else {
    const singleCookie = upstreamRes.headers.get('set-cookie');
    if (singleCookie) {
      res.setHeader('Set-Cookie', singleCookie);
    }
  }

  if (method === 'HEAD') {
    res.end();
    return;
  }

  const payload = Buffer.from(await upstreamRes.arrayBuffer());
  res.end(payload);
}
