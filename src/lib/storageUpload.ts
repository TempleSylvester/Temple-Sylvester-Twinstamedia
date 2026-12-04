import { auth } from '../firebase';
import { sanitizeImageUrl } from './urlSafety';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const INACTIVITY_STALL_TIMEOUT_MS = 600000; // 10 minutes with zero transfer progress
const FAST_OPTIMIZE_MIN_BYTES = 350 * 1024; // Files <= 350 KB upload directly with zero CPU delay
const FAST_OPTIMIZE_MAX_EDGE = 2560; // Crisp 2.5K/Retina max dimension for rapid portfolio uploads
const FAST_OPTIMIZE_QUALITY = 0.86;
const CLOUDINARY_FALLBACK_TARGET_BYTES = 9.5 * 1024 * 1024;
const SIGNATURE_CACHE_TTL_MS = 15 * 60 * 1000; // Cloudinary signed timestamps remain valid for 1 hour

function cleanEnvValue(value: unknown): string {
  return typeof value === 'string' ? value.trim().replace(/^["']|["']$/g, '') : '';
}

export const CLOUDINARY_CLOUD_NAME = cleanEnvValue(import.meta.env.VITE_CLOUDINARY_CLOUD_NAME);
export const CLOUDINARY_UPLOAD_PRESET = cleanEnvValue(
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
);

export const isCloudinaryConfigured = Boolean(
  CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET
);

export interface UploadResult {
  url: string;
  storagePath: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
}

interface SignedUploadParams {
  signature: string;
  timestamp: number;
  apiKey: string;
  cloudName: string;
  folder: string;
  allowedFormats?: string;
}

type SignatureCacheEntry =
  | { status: 'signed'; data: SignedUploadParams; expiresAt: number }
  | { status: 'not_configured'; expiresAt: number };

const signatureCache = new Map<string, SignatureCacheEntry>();
const signatureInFlight = new Map<
  string,
  Promise<{ status: 'signed'; data: SignedUploadParams } | { status: 'not_configured' }>
>();

function resolveImageMimeType(file: File): string {
  const rawType = (file.type || '').toLowerCase().trim();
  if (rawType === 'image/jpg') return 'image/jpeg';
  if (ALLOWED_TYPES.includes(rawType)) return rawType;

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'gif':
      return 'image/gif';
    case 'avif':
      return 'image/avif';
    default:
      return rawType;
  }
}

export function validateImageFile(file: File): string | null {
  const mimeType = resolveImageMimeType(file);
  if (!ALLOWED_TYPES.includes(mimeType)) {
    return 'Unsupported file format. Please upload JPG, PNG, WebP, AVIF, or GIF images.';
  }
  if (file.size <= 0) {
    return 'Selected image file is empty.';
  }
  return null;
}

function formatCloudinaryError(rawMessage?: string): string {
  const lower = (rawMessage || '').toLowerCase();
  if (lower.includes('upload preset')) {
    return 'Image upload preset was not found or is not set to Unsigned in Cloudinary. Please check your upload preset settings.';
  }
  if (lower.includes('cloud_name') || lower.includes('invalid signature')) {
    return 'Cloudinary cloud settings could not be verified. Please check your Cloudinary configuration.';
  }
  if (lower.includes('file size') || lower.includes('too large')) {
    return 'Image exceeds the upload size limit. Please compress or resize it before uploading.';
  }
  if (lower.includes('unsupported') || lower.includes('invalid image')) {
    return 'Unsupported image format. Please try JPG, PNG, WebP, AVIF, or GIF.';
  }
  return (
    rawMessage ||
    'Unable to upload this image right now. Please try again or paste an image URL below.'
  );
}

export class UploadCancelledError extends Error {
  constructor(message = 'Image upload was cancelled.') {
    super(message);
    this.name = 'UploadCancelledError';
  }
}

export function isUploadCancelledError(err: unknown): boolean {
  return (
    err instanceof UploadCancelledError ||
    (err instanceof DOMException && err.name === 'AbortError') ||
    (typeof err === 'object' &&
      err !== null &&
      'name' in err &&
      (err as { name?: unknown }).name === 'UploadCancelledError')
  );
}

class CloudinarySizeLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CloudinarySizeLimitError';
  }
}

class CloudinarySignatureError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CloudinarySignatureError';
  }
}

function isSizeLimitMessage(rawMessage?: string): boolean {
  const lower = (rawMessage || '').toLowerCase();
  return (
    lower.includes('file size') ||
    lower.includes('too large') ||
    lower.includes('maximum is') ||
    lower.includes('maximum file size') ||
    lower.includes('exceeds maximum') ||
    lower.includes('entity too large')
  );
}

function isSignatureErrorMessage(rawMessage?: string): boolean {
  const lower = (rawMessage || '').toLowerCase();
  return lower.includes('invalid signature') || lower.includes('stale request');
}

async function fetchServerSignature(
  folderSlug: string,
  mimeType: string,
  sizeBytes: number,
  idToken: string
): Promise<{ status: 'signed'; data: SignedUploadParams } | { status: 'not_configured' }> {
  let response: Response;
  try {
    response = await fetch('/api/cloudinary-sign', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ folder: folderSlug, mimeType, sizeBytes }),
    });
  } catch {
    return { status: 'not_configured' };
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error('You must be signed in with an authorized studio account to upload images.');
  }

  if (response.status === 400 || response.status === 413) {
    const errBody = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errBody?.error || 'Invalid image upload request.');
  }

  if (response.status === 404 || response.status === 501) {
    return { status: 'not_configured' };
  }

  if (!response.ok) {
    throw new Error('Unable to authorize image upload right now. Please try again.');
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return { status: 'not_configured' };
  }

  const data = (await response.json()) as Partial<SignedUploadParams>;
  if (!data.signature || !data.timestamp || !data.apiKey || !data.cloudName || !data.folder) {
    return { status: 'not_configured' };
  }

  return {
    status: 'signed',
    data: {
      signature: data.signature,
      timestamp: data.timestamp,
      apiKey: data.apiKey,
      cloudName: data.cloudName,
      folder: data.folder,
      allowedFormats: data.allowedFormats,
    },
  };
}

async function getCachedServerSignature(
  uid: string,
  folderSlug: string,
  mimeType: string,
  sizeBytes: number,
  idToken: string,
  signal?: AbortSignal
): Promise<{ status: 'signed'; data: SignedUploadParams } | { status: 'not_configured' }> {
  if (signal?.aborted) {
    throw new UploadCancelledError();
  }

  const cacheKey = `${uid}:${folderSlug}`;
  const cached = signatureCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.status === 'signed'
      ? { status: 'signed', data: cached.data }
      : { status: 'not_configured' };
  }

  let inFlight = signatureInFlight.get(cacheKey);
  if (!inFlight) {
    inFlight = fetchServerSignature(folderSlug, mimeType, sizeBytes, idToken)
      .then((result) => {
        signatureCache.set(
          cacheKey,
          result.status === 'signed'
            ? { status: 'signed', data: result.data, expiresAt: Date.now() + SIGNATURE_CACHE_TTL_MS }
            : { status: 'not_configured', expiresAt: Date.now() + SIGNATURE_CACHE_TTL_MS }
        );
        return result;
      })
      .finally(() => {
        signatureInFlight.delete(cacheKey);
      });
    signatureInFlight.set(cacheKey, inFlight);
  }

  const result = await inFlight;
  if (signal?.aborted) {
    throw new UploadCancelledError();
  }
  return result;
}

/**
 * Pre-warms Firebase token verification, backend signing endpoint, and signature cache
 * while the user is browsing files so upload startup latency is near zero.
 */
export function warmUpUploadSession(folder: string): void {
  const currentUser = auth?.currentUser;
  if (!currentUser) return;
  const folderSlug = folder.toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'general';
  void currentUser
    .getIdToken()
    .then((idToken) =>
      getCachedServerSignature(currentUser.uid, folderSlug, 'image/jpeg', 1024, idToken)
    )
    .catch(() => {
      // Ignore background warm-up errors; actual upload will surface actionable errors if needed.
    });
}

async function decodeImageForOptimization(
  file: File
): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  release: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      release: () => bitmap.close(),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unable to decode image for optimization.'));
    el.src = objectUrl;
  });

  return {
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
    draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
    release: () => URL.revokeObjectURL(objectUrl),
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

async function preOptimizeForFastUpload(
  file: File,
  mimeType: string,
  signal?: AbortSignal
): Promise<{ file: File; mimeType: string }> {
  if (
    typeof document === 'undefined' ||
    mimeType === 'image/gif' ||
    file.size <= FAST_OPTIMIZE_MIN_BYTES ||
    signal?.aborted
  ) {
    return { file, mimeType };
  }

  let decoded: Awaited<ReturnType<typeof decodeImageForOptimization>> | null = null;
  try {
    decoded = await decodeImageForOptimization(file);
    if (!decoded.width || !decoded.height) {
      return { file, mimeType };
    }
    if (signal?.aborted) {
      throw new UploadCancelledError();
    }

    const maxEdge = Math.max(decoded.width, decoded.height);
    const scale = maxEdge > FAST_OPTIMIZE_MAX_EDGE ? FAST_OPTIMIZE_MAX_EDGE / maxEdge : 1;
    const targetW = Math.max(1, Math.round(decoded.width * scale));
    const targetH = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { file, mimeType };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, targetW, targetH);
    decoded.draw(ctx, targetW, targetH);

    if (signal?.aborted) {
      throw new UploadCancelledError();
    }

    let blob = await canvasToBlob(canvas, 'image/webp', FAST_OPTIMIZE_QUALITY);
    if (!blob) {
      blob = await canvasToBlob(canvas, 'image/jpeg', FAST_OPTIMIZE_QUALITY);
    }

    if (blob && blob.size > 0 && blob.size < file.size * 0.92) {
      const finalMime = blob.type || 'image/webp';
      const ext = finalMime === 'image/jpeg' ? 'jpg' : 'webp';
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
      const optimizedFile = new File([blob], `${baseName}.${ext}`, { type: finalMime });

      if (optimizedFile.size <= CLOUDINARY_FALLBACK_TARGET_BYTES) {
        return { file: optimizedFile, mimeType: finalMime };
      }
      // If a colossal image is still >9.5 MB after 2560px WebP, continue tightening below.
    }

    if (file.size <= CLOUDINARY_FALLBACK_TARGET_BYTES) {
      return { file, mimeType };
    }

    const targetSized = await optimizeImageToTargetBytes(
      file,
      CLOUDINARY_FALLBACK_TARGET_BYTES,
      signal
    );
    return targetSized ?? { file, mimeType };
  } catch (err) {
    if (isUploadCancelledError(err)) {
      throw err;
    }
    return { file, mimeType };
  } finally {
    decoded?.release();
  }
}

async function optimizeImageToTargetBytes(
  file: File,
  targetBytes: number,
  signal?: AbortSignal
): Promise<{ file: File; mimeType: string } | null> {
  if (typeof document === 'undefined' || signal?.aborted) return null;

  const decoded = await decodeImageForOptimization(file);
  try {
    if (!decoded.width || !decoded.height) return null;
    if (signal?.aborted) throw new UploadCancelledError();

    const prefersWebP = resolveImageMimeType(file) !== 'image/jpeg';
    const outputMime = prefersWebP ? 'image/webp' : 'image/jpeg';
    const outputExt = prefersWebP ? 'webp' : 'jpg';
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';

    const scaleSteps = [1, 0.85, 0.7, 0.55, 0.4, 0.25, 0.15];
    const qualitySteps = [0.92, 0.84, 0.75, 0.65, 0.5];

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    for (const scale of scaleSteps) {
      if (signal?.aborted) throw new UploadCancelledError();
      const targetW = Math.max(1, Math.round(decoded.width * scale));
      const targetH = Math.max(1, Math.round(decoded.height * scale));
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, targetW, targetH);
      decoded.draw(ctx, targetW, targetH);

      for (const quality of qualitySteps) {
        if (signal?.aborted) throw new UploadCancelledError();
        let blob = await canvasToBlob(canvas, outputMime, quality);
        if (!blob && outputMime === 'image/webp') {
          blob = await canvasToBlob(canvas, 'image/jpeg', quality);
        }
        if (blob && blob.size > 0 && blob.size <= targetBytes) {
          const finalMime = blob.type || outputMime;
          const finalExt = finalMime === 'image/jpeg' ? 'jpg' : outputExt;
          return {
            file: new File([blob], `${baseName}.${finalExt}`, { type: finalMime }),
            mimeType: finalMime,
          };
        }
      }
    }
    return null;
  } finally {
    decoded.release();
  }
}

function postCloudinaryFormData(
  cloudName: string,
  formData: FormData,
  displayName: string,
  file: File,
  mimeType: string,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new UploadCancelledError());
      return;
    }

    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      cloudName
    )}/image/upload`;

    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);
    // Disable hard total-duration cutoff so large files or slower connections never fail mid-transfer.
    xhr.timeout = 0;

    let settled = false;
    let stallTimer: number | null = null;

    const clearStallTimer = () => {
      if (stallTimer !== null) {
        window.clearTimeout(stallTimer);
        stallTimer = null;
      }
    };

    const cleanup = () => {
      clearStallTimer();
      if (signal) {
        signal.removeEventListener('abort', handleAbort);
      }
    };

    const armStallTimer = () => {
      clearStallTimer();
      stallTimer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        try {
          xhr.abort();
        } catch {
          // Ignore abort cleanup errors
        }
        reject(
          new Error(
            'Upload stalled with no network activity for 10 minutes. Please check your connection and try again.'
          )
        );
      }, INACTIVITY_STALL_TIMEOUT_MS);
    };

    const handleAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      try {
        xhr.abort();
      } catch {
        // Ignore abort cleanup errors
      }
      reject(new UploadCancelledError());
    };

    if (signal) {
      signal.addEventListener('abort', handleAbort, { once: true });
    }

    armStallTimer();
    onProgress?.(12);

    xhr.upload.onloadstart = () => {
      if (!settled && !signal?.aborted) armStallTimer();
    };

    xhr.upload.onprogress = (event) => {
      if (settled || signal?.aborted) return;
      armStallTimer();
      if (event.lengthComputable && event.total > 0 && onProgress) {
        const pct = Math.max(15, Math.round(15 + (event.loaded / event.total) * 80));
        onProgress(Math.min(pct, 95));
      }
    };

    xhr.upload.onload = () => {
      if (!settled && !signal?.aborted) armStallTimer();
    };

    xhr.onreadystatechange = () => {
      if (!settled && !signal?.aborted && xhr.readyState >= 2) {
        armStallTimer();
      }
    };

    xhr.onabort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new UploadCancelledError());
    };

    xhr.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new Error(
          'Network error while uploading image. Please check your internet connection and try again.'
        )
      );
    };

    xhr.ontimeout = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new Error(
          'Upload stalled before finishing. Please check your internet connection and try again.'
        )
      );
    };

    xhr.onload = () => {
      if (settled) return;
      settled = true;
      cleanup();

      let parsed: {
        secure_url?: string;
        public_id?: string;
        bytes?: number;
        error?: { message?: string };
      } | null = null;

      try {
        parsed = JSON.parse(xhr.responseText);
      } catch {
        parsed = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && parsed?.secure_url) {
        const safeUrl = sanitizeImageUrl(parsed.secure_url);
        if (!safeUrl) {
          reject(new Error('Received an invalid image URL from the media server.'));
          return;
        }
        onProgress?.(100);
        resolve({
          url: safeUrl,
          storagePath: parsed.public_id ? `cloudinary:${parsed.public_id}` : '',
          name: displayName,
          mimeType,
          sizeBytes: typeof parsed.bytes === 'number' ? parsed.bytes : file.size,
        });
        return;
      }

      const rawErrorMsg = parsed?.error?.message;
      if (xhr.status === 413 || isSizeLimitMessage(rawErrorMsg)) {
        reject(new CloudinarySizeLimitError(formatCloudinaryError(rawErrorMsg)));
        return;
      }

      if ((xhr.status === 400 || xhr.status === 401 || xhr.status === 403) && isSignatureErrorMessage(rawErrorMsg)) {
        reject(new CloudinarySignatureError(formatCloudinaryError(rawErrorMsg)));
        return;
      }

      reject(new Error(formatCloudinaryError(rawErrorMsg)));
    };

    xhr.send(formData);
  });
}

async function performSingleUpload(
  displayName: string,
  file: File,
  mimeType: string,
  folderSlug: string,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal,
  forceRefreshSignature = false
): Promise<UploadResult> {
  if (signal?.aborted) {
    throw new UploadCancelledError();
  }

  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in with an authorized studio account to upload images.');
  }

  const idToken = await currentUser.getIdToken();
  if (signal?.aborted) {
    throw new UploadCancelledError();
  }

  const cacheKey = `${currentUser.uid}:${folderSlug}`;
  if (forceRefreshSignature) {
    signatureCache.delete(cacheKey);
  }

  const sigResult = await getCachedServerSignature(
    currentUser.uid,
    folderSlug,
    mimeType,
    file.size,
    idToken,
    signal
  );

  if (sigResult.status === 'signed') {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', sigResult.data.apiKey);
    formData.append('timestamp', String(sigResult.data.timestamp));
    formData.append('signature', sigResult.data.signature);
    formData.append('folder', sigResult.data.folder);
    if (sigResult.data.allowedFormats) {
      formData.append('allowed_formats', sigResult.data.allowedFormats);
    }
    try {
      return await postCloudinaryFormData(
        sigResult.data.cloudName,
        formData,
        displayName,
        file,
        mimeType,
        onProgress,
        signal
      );
    } catch (err) {
      if (!forceRefreshSignature && err instanceof CloudinarySignatureError && !signal?.aborted) {
        return performSingleUpload(
          displayName,
          file,
          mimeType,
          folderSlug,
          onProgress,
          signal,
          true
        );
      }
      throw err;
    }
  }

  if (!isCloudinaryConfigured) {
    throw new Error(
      'Cloudinary uploads are not configured yet. Add your Cloudinary variables in hosting settings, or paste an image URL below.'
    );
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', `twinstamedia/${folderSlug}`);

  return postCloudinaryFormData(
    CLOUDINARY_CLOUD_NAME,
    formData,
    displayName,
    file,
    mimeType,
    onProgress,
    signal
  );
}

export async function uploadImageToStorage(
  file: File,
  folder: string,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<UploadResult> {
  if (signal?.aborted) {
    throw new UploadCancelledError();
  }

  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in with an authorized studio account to upload images.');
  }

  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const originalName = file.name;
  const rawMimeType = resolveImageMimeType(file);
  const folderSlug = folder.toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'general';

  onProgress?.(5);

  const prepared = await preOptimizeForFastUpload(file, rawMimeType, signal);
  if (signal?.aborted) {
    throw new UploadCancelledError();
  }

  try {
    return await performSingleUpload(
      originalName,
      prepared.file,
      prepared.mimeType,
      folderSlug,
      onProgress,
      signal
    );
  } catch (err) {
    if (
      err instanceof CloudinarySizeLimitError &&
      prepared.mimeType !== 'image/gif' &&
      !signal?.aborted
    ) {
      const optimized = await optimizeImageToTargetBytes(
        file,
        CLOUDINARY_FALLBACK_TARGET_BYTES,
        signal
      );
      if (optimized) {
        onProgress?.(10);
        return performSingleUpload(
          originalName,
          optimized.file,
          optimized.mimeType,
          folderSlug,
          onProgress,
          signal
        );
      }
    }
    throw err;
  }
}

export async function runWithConcurrency<T>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<void>,
  signal?: AbortSignal
): Promise<void> {
  if (items.length === 0) return;
  let nextIndex = 0;
  const workerCount = Math.max(1, Math.min(concurrency, items.length));

  const runWorker = async () => {
    while (true) {
      if (signal?.aborted) return;
      const idx = nextIndex++;
      if (idx >= items.length) return;
      await worker(items[idx], idx);
    }
  };

  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
}

export async function deleteImageFromStorage(_storagePath?: string): Promise<void> {
  // Removing the Media Library record deletes the image from the site gallery.
  // Cloudinary asset cleanup is managed directly in the Cloudinary Media Library console
  // so no private API secrets are ever exposed in client-side code.
}
