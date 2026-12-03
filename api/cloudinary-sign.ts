import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

const OWNER_EMAIL = 'templesylvester4all@gmail.com';
const SAFE_FOLDER_RE = /^[a-z0-9_-]{1,32}$/;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);
const ALLOWED_FORMATS_PARAM = 'avif,gif,jpeg,jpg,png,webp';
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

function cleanEnv(value: string | undefined): string {
  return typeof value === 'string' ? value.trim().replace(/^["']|["']$/g, '') : '';
}

function getHeaderValue(header: string | string[] | undefined): string {
  if (typeof header === 'string') return header.trim();
  if (Array.isArray(header) && header.length > 0) return String(header[0]).trim();
  return '';
}

function resolveAllowedOrigin(req: IncomingMessage): { allowed: boolean; origin: string | null } {
  const rawOrigin = getHeaderValue(req.headers.origin);
  if (!rawOrigin) {
    return { allowed: true, origin: null };
  }

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(rawOrigin);
  } catch {
    return { allowed: false, origin: null };
  }

  if (parsedOrigin.protocol !== 'https:' && parsedOrigin.protocol !== 'http:') {
    return { allowed: false, origin: null };
  }

  const configuredOrigins = cleanEnv(process.env.ALLOWED_ORIGIN)
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  if (configuredOrigins.includes(parsedOrigin.origin.toLowerCase())) {
    return { allowed: true, origin: parsedOrigin.origin };
  }

  const forwardedHost = getHeaderValue(req.headers['x-forwarded-host']).split(',')[0]?.trim().toLowerCase();
  const rawHost = getHeaderValue(req.headers.host).toLowerCase();
  const requestHost = forwardedHost || rawHost;

  if (requestHost && parsedOrigin.host.toLowerCase() === requestHost) {
    return { allowed: true, origin: parsedOrigin.origin };
  }

  return { allowed: false, origin: null };
}

function applySecurityHeaders(res: ServerResponse, corsOrigin: string | null): void {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Vary', 'Origin');

  if (corsOrigin) {
    res.setHeader('Access-Control-Allow-Origin', corsOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
  }
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  body: Record<string, unknown>,
  corsOrigin: string | null
): void {
  res.statusCode = statusCode;
  applySecurityHeaders(res, corsOrigin);
  res.end(JSON.stringify(body));
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > 16 * 1024) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('INVALID_BODY');
  }
  return parsed as Record<string, unknown>;
}

async function verifyFirebaseToken(
  idToken: string,
  firebaseApiKey: string
): Promise<{ uid: string; email: string } | null> {
  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
      firebaseApiKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );
  if (!lookupRes.ok) return null;

  const data = (await lookupRes.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      emailVerified?: boolean;
      disabled?: boolean;
    }>;
  };
  const account = data.users?.[0];
  if (!account || account.disabled || account.emailVerified !== true) {
    return null;
  }
  const uid = (account.localId ?? '').trim();
  const email = (account.email ?? '').trim().toLowerCase();
  if (!uid || !email) return null;
  return { uid, email };
}

async function fetchFirestoreDoc(
  projectId: string,
  databaseId: string,
  docPath: string,
  idToken: string
): Promise<{ exists: boolean; fields?: Record<string, { booleanValue?: boolean }> }> {
  const encodedPath = docPath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/${encodedPath}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (res.status === 404 || res.status === 403) {
    return { exists: false };
  }
  if (!res.ok) {
    throw new Error(`FIRESTORE_LOOKUP_FAILED:${res.status}`);
  }
  const json = (await res.json()) as {
    fields?: Record<string, { booleanValue?: boolean }>;
  };
  return { exists: true, fields: json.fields };
}

async function isVerifiedServerAdmin(
  uid: string,
  email: string,
  idToken: string,
  projectId: string,
  databaseId: string
): Promise<boolean> {
  if (email === OWNER_EMAIL) {
    const ownerDoc = await fetchFirestoreDoc(
      projectId,
      databaseId,
      'accessConfig/primaryOwner',
      idToken
    );
    const delisted = ownerDoc.exists && ownerDoc.fields?.delisted?.booleanValue === true;
    if (!delisted) return true;
  }

  const [backupDoc, adminDoc] = await Promise.all([
    fetchFirestoreDoc(projectId, databaseId, `backupAdmins/${email}`, idToken),
    fetchFirestoreDoc(projectId, databaseId, `admins/${uid}`, idToken),
  ]);

  return backupDoc.exists || adminDoc.exists;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const originCheck = resolveAllowedOrigin(req);
  if (!originCheck.allowed) {
    sendJson(res, 403, { error: 'Origin not allowed.' }, null);
    return;
  }

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    applySecurityHeaders(res, originCheck.origin);
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    sendJson(res, 405, { error: 'Method not allowed.' }, originCheck.origin);
    return;
  }

  const authHeader = req.headers.authorization;
  const match = typeof authHeader === 'string' ? /^Bearer\s+(.+)$/i.exec(authHeader) : null;
  const idToken = match?.[1]?.trim() ?? '';
  if (!idToken) {
    sendJson(res, 401, { error: 'Authentication required.' }, originCheck.origin);
    return;
  }

  const cloudName =
    cleanEnv(process.env.CLOUDINARY_CLOUD_NAME) || cleanEnv(process.env.VITE_CLOUDINARY_CLOUD_NAME);
  const apiKey = cleanEnv(process.env.CLOUDINARY_API_KEY);
  const apiSecret = cleanEnv(process.env.CLOUDINARY_API_SECRET);
  const firebaseApiKey =
    cleanEnv(process.env.FIREBASE_API_KEY) || cleanEnv(process.env.VITE_FIREBASE_API_KEY);
  const firebaseProjectId =
    cleanEnv(process.env.FIREBASE_PROJECT_ID) || cleanEnv(process.env.VITE_FIREBASE_PROJECT_ID);
  const firebaseDatabaseId =
    cleanEnv(process.env.FIREBASE_DATABASE_ID) ||
    cleanEnv(process.env.VITE_FIREBASE_DATABASE_ID) ||
    '(default)';

  if (!cloudName || !apiKey || !apiSecret || !firebaseApiKey || !firebaseProjectId) {
    sendJson(
      res,
      501,
      {
        error: 'Server-signed uploads are not configured.',
        code: 'SIGNED_UPLOAD_NOT_CONFIGURED',
      },
      originCheck.origin
    );
    return;
  }

  let verifiedUser: { uid: string; email: string } | null = null;
  try {
    verifiedUser = await verifyFirebaseToken(idToken, firebaseApiKey);
  } catch {
    sendJson(res, 502, { error: 'Unable to verify authentication session.' }, originCheck.origin);
    return;
  }

  if (!verifiedUser) {
    sendJson(res, 401, { error: 'Invalid or unverified authentication session.' }, originCheck.origin);
    return;
  }

  try {
    const authorized = await isVerifiedServerAdmin(
      verifiedUser.uid,
      verifiedUser.email,
      idToken,
      firebaseProjectId,
      firebaseDatabaseId
    );
    if (!authorized) {
      sendJson(res, 403, { error: 'Administrator privileges required.' }, originCheck.origin);
      return;
    }
  } catch {
    sendJson(res, 502, { error: 'Unable to verify administrator privileges.' }, originCheck.origin);
    return;
  }

  let body: Record<string, unknown> = {};
  try {
    body = await readJsonBody(req);
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { error: 'Request payload too large.' }, originCheck.origin);
      return;
    }
    sendJson(res, 400, { error: 'Invalid JSON request body.' }, originCheck.origin);
    return;
  }

  const rawFolder = typeof body.folder === 'string' ? body.folder.toLowerCase().trim() : '';
  if (!SAFE_FOLDER_RE.test(rawFolder)) {
    sendJson(res, 400, { error: 'Invalid upload folder name.' }, originCheck.origin);
    return;
  }

  const rawMimeType = typeof body.mimeType === 'string' ? body.mimeType.toLowerCase().trim() : '';
  if (!ALLOWED_MIME_TYPES.has(rawMimeType)) {
    sendJson(
      res,
      400,
      { error: 'Unsupported file type. Only JPG, PNG, WebP, GIF, and AVIF images are allowed.' },
      originCheck.origin
    );
    return;
  }

  const sizeBytes = typeof body.sizeBytes === 'number' ? body.sizeBytes : NaN;
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    sendJson(res, 400, { error: 'Invalid image file size.' }, originCheck.origin);
    return;
  }
  if (sizeBytes > MAX_UPLOAD_BYTES) {
    sendJson(
      res,
      413,
      { error: 'Image exceeds the 10 MB upload limit.' },
      originCheck.origin
    );
    return;
  }

  const cloudinaryFolder = `twinstamedia/${rawFolder}`;
  const timestamp = Math.floor(Date.now() / 1000);

  // Cloudinary signature: SHA-1 of alphabetically sorted upload params + apiSecret
  const paramsToSign = `allowed_formats=${ALLOWED_FORMATS_PARAM}&folder=${cloudinaryFolder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash('sha1')
    .update(`${paramsToSign}${apiSecret}`)
    .digest('hex');

  sendJson(
    res,
    200,
    {
      signature,
      timestamp,
      apiKey,
      cloudName,
      folder: cloudinaryFolder,
      allowedFormats: ALLOWED_FORMATS_PARAM,
    },
    originCheck.origin
  );
}
