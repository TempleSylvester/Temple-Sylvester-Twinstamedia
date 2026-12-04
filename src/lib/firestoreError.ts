import { ADMIN_EMAIL, FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID, auth } from '../firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  _path: string | null,
  isVerifiedAdmin = false
): never {
  const code =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code?: unknown }).code === 'string'
      ? (error as { code: string }).code
      : '';

  if (import.meta.env.DEV) {
    console.error(`Firestore ${operationType} failed:`, code || 'unknown-error');
  }

  if (code === 'permission-denied') {
    const currentEmail = auth?.currentUser?.email?.trim().toLowerCase() ?? '';
    const isOwnerSession =
      Boolean(auth?.currentUser?.emailVerified) && currentEmail === ADMIN_EMAIL.toLowerCase();
    if (isOwnerSession || (Boolean(auth?.currentUser?.emailVerified) && isVerifiedAdmin)) {
      const targetProject = FIREBASE_PROJECT_ID || 'unknown';
      const targetDb = FIRESTORE_DATABASE_ID || '(default)';
      const targetPath = _path ? ` (${operationType} ${_path})` : '';
      throw new Error(
        `Database write was blocked by Firestore Security Rules${targetPath} on project "${targetProject}" / database "${targetDb}". Verify that your latest firestore.rules are published to that exact project and database in Firebase Console → Firestore Database → Rules.`
      );
    }
    throw new Error('Unauthorized: Please sign in with an authorized studio account.');
  }

  if (code === 'unauthenticated') {
    throw new Error('Unauthorized: Please sign in with an authorized studio account.');
  }

  throw new Error('Unable to complete the request right now. Please try again.');
}
