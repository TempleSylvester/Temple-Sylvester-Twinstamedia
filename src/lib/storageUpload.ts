import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from '../firebase';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

export interface UploadResult {
  url: string;
  storagePath: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'Unsupported file format. Please upload JPG, PNG, WebP, AVIF, or GIF images.';
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'Image exceeds the 10 MB upload limit. Please compress or resize before uploading.';
  }
  return null;
}

export function uploadImageToStorage(
  file: File,
  folder: string,
  onProgress?: (percent: number) => void
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    if (!storage) {
      reject(new Error('Media storage is not configured in this environment.'));
      return;
    }

    const validationError = validateImageFile(file);
    if (validationError) {
      reject(new Error(validationError));
      return;
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `portfolio/${folder.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}/${Date.now()}_${safeName}`;
    const storageRef = ref(storage, storagePath);

    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => {
        reject(error);
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({
            url,
            storagePath,
            name: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
          });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function deleteImageFromStorage(storagePath?: string): Promise<void> {
  if (!storagePath || !storage) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    console.warn('Could not delete file from Firebase Storage:', err);
  }
}
