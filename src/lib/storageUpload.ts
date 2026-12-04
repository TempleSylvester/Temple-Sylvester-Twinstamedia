import { auth } from '../firebase';
import { sanitizeImageUrl } from './urlSafety';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const INACTIVITY_STALL_TIMEOUT_MS = 600000; // 10 minutes with zero transfer progress
const CLOUDINARY_FALLBACK_TARGET_BYTES = 9.5 * 1024 * 1024;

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

async function requestServerSignature(
  folderSlug: string,
  mimeType: string,
  sizeBytes: number,
  idToken: string,
  signal?: AbortSignal
): Promise<{ status: 'signed'; data: SignedUploadParams } | { status: 'not_configured' }> {
  if (signal?.aborted) {
    throw new UploadCancelledError();
  }

  let response: Response;
  try {
    response = await fetch('/api/cloudinary-sign', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ folder: folderSlug, mimeType, sizeBytes }),
      signal,
    });
  } catch (err) {
    if (signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      throw new UploadCancelledError();
    }
    return { status: 'not_configured' };
  }

  if (signal?.aborted) {
    throw new UploadCancelledError();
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

class CloudinarySizeLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CloudinarySizeLimitError';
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

async function decodeImageForOptimization(
  file: File
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; release: () => void }> {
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
    onProgress?.(5);

    xhr.upload.onloadstart = () => {
      if (!settled && !signal?.aborted) armStallTimer();
    };

    xhr.upload.onprogress = (event) => {
      if (settled || signal?.aborted) return;
      armStallTimer();
      if (event.lengthComputable && event.total > 0 && onProgress) {
        const pct = Math.max(5, Math.round((event.loaded / event.total) * 95));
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
          name: file.name,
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

      reject(new Error(formatCloudinaryError(rawErrorMsg)));
    };

    xhr.send(formData);
  });
}

async function performSingleUpload(
  file: File,
  mimeType: string,
  folderSlug: string,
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

  const idToken = await currentUser.getIdToken();
  if (signal?.aborted) {
    throw new UploadCancelledError();
  }

  const sigResult = await requestServerSignature(folderSlug, mimeType, file.size, idToken, signal);
  if (signal?.aborted) {
    throw new UploadCancelledError();
  }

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
    return postCloudinaryFormData(
      sigResult.data.cloudName,
      formData,
      file,
      mimeType,
      onProgress,
      signal
    );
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

  return postCloudinaryFormData(CLOUDINARY_CLOUD_NAME, formData, file, mimeType, onProgress, signal);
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

  const mimeType = resolveImageMimeType(file);
  const folderSlug = folder.toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'general';

  try {
    return await performSingleUpload(file, mimeType, folderSlug, onProgress, signal);
  } catch (err) {
    if (
      err instanceof CloudinarySizeLimitError &&
      mimeType !== 'image/gif' &&
      !signal?.aborted
    ) {
      const optimized = await optimizeImageToTargetBytes(
        file,
        CLOUDINARY_FALLBACK_TARGET_BYTES,
        signal
      );
      if (optimized) {
        onProgress?.(5);
        return performSingleUpload(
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

export async function deleteImageFromStorage(_storagePath?: string): Promise<void> {
  // Removing the Media Library record deletes the image from the site gallery.
  // Cloudinary asset cleanup is managed directly in the Cloudinary Media Library console
  // so no private API secrets are ever exposed in client-side code.
}
