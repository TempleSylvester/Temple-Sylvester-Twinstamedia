import { FirebaseApp, initializeApp } from 'firebase/app';
import { Auth, GoogleAuthProvider, getAuth } from 'firebase/auth';
import { Firestore, doc, getDocFromServer, getFirestore } from 'firebase/firestore';

interface FirebaseAppletConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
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

function normalizeHost(value: unknown): string {
  const cleaned = cleanEnvValue(value);
  if (!cleaned) return '';
  return cleaned
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    .trim();
}

function normalizeProjectId(value: unknown): string {
  return normalizeHost(value).split('.')[0].trim();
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

const DEFAULT_PRODUCTION_AUTH_PROXY = 'temple-sylvester-twinstamedia.vercel.app';

function resolveAuthDomain(configuredDomain: string, fallbackProjectId: string): string {
  const sameOriginFlag = cleanEnvValue(import.meta.env.VITE_FIREBASE_SAME_ORIGIN_AUTH).toLowerCase();
  const sameOriginDisabled = sameOriginFlag === 'false' || sameOriginFlag === '0';
  const explicitProxyHost = normalizeHost(import.meta.env.VITE_FIREBASE_AUTH_PROXY_DOMAIN);

  if (!sameOriginDisabled && typeof window !== 'undefined' && window.location.protocol === 'https:') {
    const hostname = window.location.hostname.toLowerCase();

    if (hostname.endsWith('.run.app')) {
      if (explicitProxyHost) {
        return explicitProxyHost;
      }
      if (fallbackProjectId.toLowerCase() === 'temple-sylvester') {
        return DEFAULT_PRODUCTION_AUTH_PROXY;
      }
    } else if (
      hostname !== 'localhost' &&
      hostname !== '127.0.0.1' &&
      !hostname.endsWith('.firebaseapp.com') &&
      !hostname.endsWith('.web.app')
    ) {
      return window.location.host;
    }
  }

  return configuredDomain || (fallbackProjectId ? `${fallbackProjectId}.firebaseapp.com` : '');
}

const envJsonConfig = parseEnvConfig(import.meta.env.VITE_FIREBASE_CONFIG);

const projectId =
  normalizeProjectId(import.meta.env.VITE_FIREBASE_PROJECT_ID) ||
  normalizeProjectId(envJsonConfig.projectId) ||
  normalizeProjectId(localConfig?.projectId);

const configuredAuthDomain =
  normalizeHost(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) ||
  normalizeHost(envJsonConfig.authDomain) ||
  normalizeHost(localConfig?.authDomain);

const firebaseConfig: FirebaseAppletConfig = {
  apiKey:
    cleanEnvValue(import.meta.env.VITE_FIREBASE_API_KEY) ||
    cleanEnvValue(envJsonConfig.apiKey) ||
    cleanEnvValue(localConfig?.apiKey),
  authDomain: resolveAuthDomain(configuredAuthDomain, projectId),
  projectId,
  storageBucket:
    normalizeHost(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) ||
    normalizeHost(envJsonConfig.storageBucket) ||
    normalizeHost(localConfig?.storageBucket) ||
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

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;

if (isFirebaseConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app, FIRESTORE_DATABASE_ID);
    auth = getAuth(app);
  } catch {
    if (import.meta.env.DEV) {
      console.warn('Firebase initialization skipped.');
    }
    app = null;
    db = null;
    auth = null;
  }
}

export { app, db, auth };

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

async function testConnection() {
  if (!isFirebaseConfigured || !db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      import.meta.env.DEV &&
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration: client is offline.');
    }
  }
}

void testConnection();
