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
  _path: string | null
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

  if (code === 'permission-denied' || code === 'unauthenticated') {
    throw new Error('Unauthorized: Please sign in with an authorized studio account.');
  }

  throw new Error('Unable to complete the request right now. Please try again.');
}
