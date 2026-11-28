import { FirebaseApp, initializeApp } from 'firebase/app';
import { Auth, GoogleAuthProvider, getAuth } from 'firebase/auth';
import { Firestore, doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { FirebaseStorage, getStorage } from 'firebase/storage';

interface FirebaseAppletConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  storageBucket: string;
  messagingSenderId?: string;
  measurementId?: string;
}

const localConfigModules = import.meta.glob<{ default: FirebaseAppletConfig }>(
  '/firebase-applet-config.json',
  { eager: true }
);
const localConfig = localConfigModules['/firebase-applet-config.json']?.default;

function cleanEnvValue(value: unknown): string {
  return typeof value === 'string' ? value.trim().replace(/^["']|["']$/g, '') : '';
}

function parseEnvConfig(raw: unknown): Partial<FirebaseAppletConfig> {
  if (typeof raw !== 'string') return {};
  let trimmed = raw.trim();
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  if (!trimmed.startsWith('{')) return {};
  try {
    return JSON.parse(trimmed) as Partial<FirebaseAppletConfig>;
  } catch {
    return {};
  }
}

const envJsonConfig = parseEnvConfig(import.meta.env.VITE_FIREBASE_CONFIG);

const projectId =
  cleanEnvValue(import.meta.env.VITE_FIREBASE_PROJECT_ID) ||
  cleanEnvValue(envJsonConfig.projectId) ||
  cleanEnvValue(localConfig?.projectId);

const firebaseConfig: FirebaseAppletConfig = {
  apiKey:
    cleanEnvValue(import.meta.env.VITE_FIREBASE_API_KEY) ||
    cleanEnvValue(envJsonConfig.apiKey) ||
    cleanEnvValue(localConfig?.apiKey),
  authDomain:
    cleanEnvValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) ||
    cleanEnvValue(envJsonConfig.authDomain) ||
    cleanEnvValue(localConfig?.authDomain) ||
    (projectId ? `${projectId}.firebaseapp.com` : ''),
  projectId,
  storageBucket:
    cleanEnvValue(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) ||
    cleanEnvValue(envJsonConfig.storageBucket) ||
    cleanEnvValue(localConfig?.storageBucket) ||
    (projectId ? `${projectId}.firebasestorage.app` : ''),
  messagingSenderId:
    cleanEnvValue(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID) ||
    cleanEnvValue(envJsonConfig.messagingSenderId) ||
    cleanEnvValue(localConfig?.messagingSenderId),
  appId:
    cleanEnvValue(import.meta.env.VITE_FIREBASE_APP_ID) ||
    cleanEnvValue(envJsonConfig.appId) ||
    cleanEnvValue(localConfig?.appId),
  firestoreDatabaseId:
    cleanEnvValue(import.meta.env.VITE_FIREBASE_DATABASE_ID) ||
    cleanEnvValue(envJsonConfig.firestoreDatabaseId) ||
    cleanEnvValue(localConfig?.firestoreDatabaseId) ||
    '(default)',
  measurementId:
    cleanEnvValue(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID) ||
    cleanEnvValue(envJsonConfig.measurementId) ||
    cleanEnvValue(localConfig?.measurementId),
};

export const ADMIN_EMAIL = 'templesylvester4all@gmail.com';
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIRESTORE_DATABASE_ID = firebaseConfig.firestoreDatabaseId || '(default)';
export const STORAGE_BUCKET = firebaseConfig.storageBucket;

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;
let storage: FirebaseStorage | null = null;

if (isFirebaseConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app, FIRESTORE_DATABASE_ID);
    auth = getAuth(app);
    storage = getStorage(app);
  } catch (err) {
    console.warn('Firebase initialization skipped:', err);
    app = null;
    db = null;
    auth = null;
    storage = null;
  }
}

export { app, db, auth, storage };

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

async function testConnection() {
  if (!isFirebaseConfigured || !db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
    }
  }
}

void testConnection();
