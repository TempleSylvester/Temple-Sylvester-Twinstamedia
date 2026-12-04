import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  isFirebaseConfigured,
} from '../firebase';
import { OperationType, handleFirestoreError } from '../lib/firestoreError';
import {
  containsDangerousMarkup,
  sanitizeHref,
  sanitizeImageUrl,
  sanitizePlainText,
} from '../lib/urlSafety';
import {
  DEFAULT_ABOUT_CONTENT,
  DEFAULT_ABOUT_PHOTO_URL,
  DEFAULT_BRAND_LOGO_URL,
  DEFAULT_CATEGORIES,
  DEFAULT_CONTACT_CONTENT,
  DEFAULT_HOME_CONTENT,
  DEFAULT_OG_IMAGE_URL,
  DEFAULT_PROJECTS,
  DEFAULT_SERVICES,
  DEFAULT_SETTINGS_CONTENT,
  DEFAULT_TESTIMONIALS,
} from '../lib/seedDefaults';
import {
  AboutContent,
  BackupAdminItem,
  CategoryItem,
  ContactContent,
  EnquiryItem,
  HomeContent,
  MediaAssetItem,
  PrimaryOwnerConfig,
  ProjectItem,
  ServiceItem,
  SettingsContent,
  TestimonialItem,
} from '../types/portfolio';

const EMAIL_KEY_REGEX = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/;
const MIN_SECURITY_CODE_LENGTH = 6;

const ALLOWED_SITE_CONTENT_KEYS: Record<
  'home' | 'about' | 'contact' | 'settings',
  readonly string[]
> = {
  home: [
    'docType',
    'brandName',
    'studioName',
    'logoUrl',
    'headline',
    'introduction',
    'navSelectedDesc',
    'navServicesDesc',
    'navAboutDesc',
    'navContactDesc',
    'footerText',
  ],
  about: [
    'docType',
    'fullName',
    'roleTitle',
    'profilePhotoUrl',
    'aboutIntro',
    'biography',
    'philosophy',
    'experience',
    'skills',
    'tools',
    'location',
    'availability',
  ],
  contact: ['docType', 'email', 'whatsapp', 'linkedin', 'behance', 'instagram', 'otherLinks'],
  settings: [
    'docType',
    'brandName',
    'studioName',
    'logoUrl',
    'seoTitle',
    'seoDescription',
    'seoKeywords',
    'ogImage',
    'ogSiteName',
    'twitterCard',
    'projectsSeoTitle',
    'projectsSeoDescription',
    'servicesSeoTitle',
    'servicesSeoDescription',
    'aboutSeoTitle',
    'aboutSeoDescription',
    'contactSeoTitle',
    'contactSeoDescription',
  ],
};

function getTimestampMillis(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'object' && value !== null) {
    const maybeTs = value as { toMillis?: () => number; seconds?: number };
    if (typeof maybeTs.toMillis === 'function') return maybeTs.toMillis();
    if (typeof maybeTs.seconds === 'number') return maybeTs.seconds * 1000;
  }
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function hasAnyDangerousMarkup(value: unknown): boolean {
  if (typeof value === 'string') {
    return containsDangerousMarkup(value);
  }
  if (Array.isArray(value)) {
    return value.some((item) => hasAnyDangerousMarkup(item));
  }
  if (value && typeof value === 'object') {
    return Object.values(value).some((v) => hasAnyDangerousMarkup(v));
  }
  return false;
}

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateRecoverySecurityCode(): string {
  const arr = new Uint32Array(1);
  window.crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

function isEmbeddedIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

function formatAuthError(err: unknown): { code: string; message: string } {
  const code =
    typeof err === 'object' && err !== null && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
      ? (err as { code: string }).code
      : '';

  switch (code) {
    case 'auth/popup-blocked':
      return {
        code,
        message: isEmbeddedIframe()
          ? 'Sign-in was blocked in this preview window. Please open Studio Admin in a new browser tab to sign in.'
          : 'Your browser blocked the sign-in window. Please allow pop-ups or use the alternate sign-in option below.',
      };
    case 'auth/unauthorized-domain': {
      const currentHost =
        typeof window !== 'undefined' && window.location.hostname
          ? ` ("${window.location.hostname}")`
          : '';
      return {
        code,
        message: `This web address${currentHost} is not authorized yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.`,
      };
    }
    case 'auth/popup-closed-by-user':
      return {
        code,
        message: isEmbeddedIframe()
          ? 'The sign-in window closed before completing. Try again or open Studio Admin in a new browser tab.'
          : 'The sign-in pop-up closed before completing. Try again or use page redirect sign-in below.',
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: 'A previous sign-in window was still open. Please try signing in again.',
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        message: 'Google Sign-In is disabled in Firebase Console. Enable Google under Authentication → Sign-in method.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        message:
          'Unable to reach the Google Sign-In server. Check your internet connection or enable same-origin auth proxying (VITE_FIREBASE_SAME_ORIGIN_AUTH=true).',
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return {
        code,
        message: 'Incorrect email or password. Please check your details and try again.',
      };
    case 'auth/user-disabled':
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        message: 'This email is restricted. Please contact support.',
      };
    case 'auth/too-many-requests':
      return {
        code,
        message: 'Too many sign-in attempts. Please wait a moment and try again.',
      };
    default:
      return {
        code,
        message: 'Unable to sign in. Please contact support.',
      };
  }
}

interface PortfolioContextValue {
  // Auth
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isOwner: boolean;
  primaryDelisted: boolean;
  ownerConfig: PrimaryOwnerConfig | null;
  authError: string | null;
  authErrorCode: string | null;
  signInAdmin: () => Promise<void>;
  signInAdminWithRedirect: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  backupAdmins: BackupAdminItem[];
  addBackupAdminEmail: (email: string, label?: string) => Promise<void>;
  removeBackupAdminEmail: (email: string) => Promise<void>;
  delistPrimaryOwner: (code: string) => Promise<void>;
  relistPrimaryOwner: (code: string) => Promise<void>;
  requestCodeRecovery: (targetEmail: string) => Promise<{ targetEmail: string; code: string }>;

  // Public & Admin data
  loading: boolean;
  hasFirestoreContent: boolean;
  needsInitialSeed: boolean;
  projects: ProjectItem[];
  publishedProjects: ProjectItem[];
  featuredProjects: ProjectItem[];
  categories: CategoryItem[];
  services: ServiceItem[];
  visibleServices: ServiceItem[];
  testimonials: TestimonialItem[];
  visibleTestimonials: TestimonialItem[];
  homeContent: HomeContent;
  aboutContent: AboutContent;
  contactContent: ContactContent;
  settingsContent: SettingsContent;
  mediaAssets: MediaAssetItem[];
  enquiries: EnquiryItem[];

  // Actions
  seedInitialContent: () => Promise<void>;
  saveProject: (project: Omit<ProjectItem, 'createdAt' | 'updatedAt'>, isNew: boolean) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  saveCategory: (category: Omit<CategoryItem, 'updatedAt'>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  saveService: (service: Omit<ServiceItem, 'updatedAt'>) => Promise<void>;
  deleteService: (id: string) => Promise<void>;
  saveTestimonial: (testimonial: Omit<TestimonialItem, 'updatedAt'>) => Promise<void>;
  deleteTestimonial: (id: string) => Promise<void>;
  saveSiteContent: (
    docId: 'home' | 'about' | 'contact' | 'settings',
    data: HomeContent | AboutContent | ContactContent | SettingsContent
  ) => Promise<void>;
  saveMediaRecord: (asset: Omit<MediaAssetItem, 'createdAt'>) => Promise<void>;
  deleteMediaRecord: (id: string) => Promise<void>;
  submitEnquiry: (payload: {
    name: string;
    email: string;
    projectType: string;
    budgetRange: string;
    description: string;
  }) => Promise<void>;
  updateEnquiryStatus: (id: string, status: 'new' | 'reviewed' | 'archived') => Promise<void>;
  deleteEnquiry: (id: string) => Promise<void>;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export const PortfolioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [primaryDelisted, setPrimaryDelisted] = useState(false);
  const [ownerConfig, setOwnerConfig] = useState<PrimaryOwnerConfig | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [firestoreProjects, setFirestoreProjects] = useState<ProjectItem[]>([]);
  const [firestoreCategories, setFirestoreCategories] = useState<CategoryItem[]>([]);
  const [firestoreServices, setFirestoreServices] = useState<ServiceItem[]>([]);
  const [firestoreTestimonials, setFirestoreTestimonials] = useState<TestimonialItem[]>([]);
  const [firestoreHome, setFirestoreHome] = useState<HomeContent | null>(null);
  const [firestoreAbout, setFirestoreAbout] = useState<AboutContent | null>(null);
  const [firestoreContact, setFirestoreContact] = useState<ContactContent | null>(null);
  const [firestoreSettings, setFirestoreSettings] = useState<SettingsContent | null>(null);
  const [mediaAssets, setMediaAssets] = useState<MediaAssetItem[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [backupAdmins, setBackupAdmins] = useState<BackupAdminItem[]>([]);
  const [hasFirestoreContent, setHasFirestoreContent] = useState(false);

  // Monitor auth state and verify admin / backup admin authorization
  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setUser(null);
      setIsAdmin(false);
      setIsOwner(false);
      setPrimaryDelisted(false);
      setOwnerConfig(null);
      setAuthReady(true);
      return;
    }

    let active = true;
    let authCheckSeq = 0;
    let redirectError: { code: string; message: string } | null = null;
    const database = db;
    const authClient = auth;

    void getRedirectResult(authClient).catch((err) => {
      if (!active || authClient.currentUser) return;
      const formatted = formatAuthError(err);
      redirectError = formatted;
      setAuthErrorCode(formatted.code || null);
      setAuthError(formatted.message);
    });

    const unsubscribe = onAuthStateChanged(authClient, async (nextUser) => {
      const currentSeq = ++authCheckSeq;
      const isStale = () => !active || currentSeq !== authCheckSeq;

      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setIsOwner(false);
        setPrimaryDelisted(false);
        setOwnerConfig(null);
        if (redirectError) {
          setAuthErrorCode(redirectError.code || null);
          setAuthError(redirectError.message);
        }
        setAuthReady(true);
        return;
      }

      redirectError = null;
      setAuthError(null);
      setAuthErrorCode(null);

      if (!nextUser.emailVerified) {
        setIsAdmin(false);
        setIsOwner(false);
        setAuthReady(true);
        setAuthError('Please verify your email address before signing in.');
        return;
      }

      const normalizedEmail = nextUser.email?.trim().toLowerCase() ?? '';
      const ownerEmailMatches = normalizedEmail === ADMIN_EMAIL.toLowerCase();

      if (ownerEmailMatches) {
        try {
          const ownerConfigSnap = await getDoc(doc(database, 'accessConfig', 'primaryOwner')).catch(
            () => null
          );
          if (isStale()) return;

          const configData = ownerConfigSnap?.exists()
            ? (ownerConfigSnap.data() as PrimaryOwnerConfig)
            : null;
          const delisted = configData?.delisted === true;
          setOwnerConfig(configData);
          setPrimaryDelisted(delisted);

          if (!delisted) {
            setIsOwner(true);
            setIsAdmin(true);
            setAuthReady(true);
            return;
          }
        } catch {
          if (isStale()) return;
          setPrimaryDelisted(false);
          setIsOwner(true);
          setIsAdmin(true);
          setAuthReady(true);
          return;
        }
      }

      if (isStale()) return;
      setIsOwner(false);

      try {
        const [adminDoc, backupDoc] = await Promise.all([
          getDoc(doc(database, 'admins', nextUser.uid)).catch(() => null),
          normalizedEmail && EMAIL_KEY_REGEX.test(normalizedEmail)
            ? getDoc(doc(database, 'backupAdmins', normalizedEmail)).catch(() => null)
            : Promise.resolve(null),
        ]);
        if (isStale()) return;

        if (adminDoc?.exists() || backupDoc?.exists()) {
          setIsAdmin(true);
        } else {
          setIsAdmin(false);
          setAuthError(
            ownerEmailMatches
              ? 'This email is restricted. Please sign in with an authorized backup account or contact support.'
              : 'This email is restricted. Please sign in with an authorized studio account.'
          );
        }
      } catch {
        if (isStale()) return;
        setIsAdmin(false);
        setAuthError('This email is restricted. Please sign in with an authorized studio account.');
      } finally {
        if (!isStale()) {
          setAuthReady(true);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Subscribe to public portfolio data (or full admin view when authenticated as admin)
  useEffect(() => {
    if (!authReady) return;

    if (!isFirebaseConfigured || !db) {
      setLoading(false);
      return;
    }

    const database = db;
    const unsubscribers: (() => void)[] = [];

    const projectsQuery = isAdmin
      ? collection(database, 'projects')
      : query(collection(database, 'projects'), where('status', '==', 'published'));

    unsubscribers.push(
      onSnapshot(
        projectsQuery,
        (snapshot) => {
          const items = snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ProjectItem, 'id'>),
          }));
          items.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
          setFirestoreProjects(items);
          if (items.length > 0) setHasFirestoreContent(true);
          setLoading(false);
        },
        () => {
          if (import.meta.env.DEV) {
            console.warn('Live projects unavailable; using built-in showcase defaults.');
          }
          setLoading(false);
        }
      )
    );

    unsubscribers.push(
      onSnapshot(
        collection(database, 'categories'),
        (snapshot) => {
          const items = snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CategoryItem, 'id'>),
          }));
          items.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
          setFirestoreCategories(items);
          if (items.length > 0) setHasFirestoreContent(true);
        },
        () => {
          if (import.meta.env.DEV) {
            console.warn('Live categories unavailable; using built-in defaults.');
          }
        }
      )
    );

    const servicesQuery = isAdmin
      ? collection(database, 'services')
      : query(collection(database, 'services'), where('visible', '==', true));

    unsubscribers.push(
      onSnapshot(
        servicesQuery,
        (snapshot) => {
          const items = snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ServiceItem, 'id'>),
          }));
          items.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
          setFirestoreServices(items);
          if (items.length > 0) setHasFirestoreContent(true);
        },
        () => {
          if (import.meta.env.DEV) {
            console.warn('Live services unavailable; using built-in defaults.');
          }
        }
      )
    );

    const testimonialsQuery = isAdmin
      ? collection(database, 'testimonials')
      : query(collection(database, 'testimonials'), where('visible', '==', true));

    unsubscribers.push(
      onSnapshot(
        testimonialsQuery,
        (snapshot) => {
          const items = snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<TestimonialItem, 'id'>),
          }));
          items.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
          setFirestoreTestimonials(items);
          if (items.length > 0) setHasFirestoreContent(true);
        },
        () => {
          if (import.meta.env.DEV) {
            console.warn('Live testimonials unavailable; using built-in defaults.');
          }
        }
      )
    );

    unsubscribers.push(
      onSnapshot(
        collection(database, 'siteContent'),
        (snapshot) => {
          if (!snapshot.empty) {
            setHasFirestoreContent(true);
          }
          snapshot.docs.forEach((d) => {
            const data = d.data();
            if (d.id === 'home') setFirestoreHome(data as HomeContent);
            if (d.id === 'about') setFirestoreAbout(data as AboutContent);
            if (d.id === 'contact') setFirestoreContact(data as ContactContent);
            if (d.id === 'settings') setFirestoreSettings(data as SettingsContent);
          });
        },
        () => {
          if (import.meta.env.DEV) {
            console.warn('Live site content unavailable; using built-in defaults.');
          }
        }
      )
    );

    if (isAdmin) {
      unsubscribers.push(
        onSnapshot(
          collection(database, 'media'),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<MediaAssetItem, 'id'>),
            }));
            items.sort(
              (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
            );
            setMediaAssets(items);
          },
          () => {
            if (import.meta.env.DEV) {
              console.warn('Unable to subscribe to media assets.');
            }
          }
        )
      );

      unsubscribers.push(
        onSnapshot(
          collection(database, 'enquiries'),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<EnquiryItem, 'id'>),
            }));
            items.sort(
              (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
            );
            setEnquiries(items);
          },
          () => {
            if (import.meta.env.DEV) {
              console.warn('Unable to subscribe to enquiries.');
            }
          }
        )
      );
      unsubscribers.push(
        onSnapshot(
          doc(database, 'accessConfig', 'primaryOwner'),
          (snap) => {
            if (snap.exists()) {
              const data = snap.data() as PrimaryOwnerConfig;
              setOwnerConfig(data);
              setPrimaryDelisted(data.delisted === true);
            } else {
              setOwnerConfig(null);
              setPrimaryDelisted(false);
            }
          },
          () => {
            // Ignore read errors if governance doc isn't accessible to current role
          }
        )
      );

      if (isOwner || primaryDelisted) {
        unsubscribers.push(
          onSnapshot(
            collection(database, 'backupAdmins'),
            (snapshot) => {
              const items = snapshot.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Omit<BackupAdminItem, 'id'>),
              }));
              setBackupAdmins(items);
            },
            () => {
              if (import.meta.env.DEV) {
                console.warn('Unable to subscribe to backup admin list.');
              }
            }
          )
        );
      } else {
        setBackupAdmins([]);
      }
    } else {
      setMediaAssets([]);
      setEnquiries([]);
      setBackupAdmins([]);
    }

    return () => {
      unsubscribers.forEach((u) => u());
    };
  }, [authReady, isAdmin, isOwner, primaryDelisted]);

  const signInAdmin = useCallback(async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    if (!isFirebaseConfigured || !auth || !db) {
      setAuthError('Unable to sign in right now. Please contact support.');
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const formatted = formatAuthError(err);
      if (
        (formatted.code === 'auth/popup-blocked' ||
          formatted.code === 'auth/operation-not-supported-in-this-environment') &&
        !isEmbeddedIframe()
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          const redirectFormatted = formatAuthError(redirectErr);
          setAuthErrorCode(redirectFormatted.code || null);
          setAuthError(redirectFormatted.message);
          return;
        }
      }
      setAuthErrorCode(formatted.code || null);
      setAuthError(formatted.message);
    }
  }, []);

  const signInAdminWithRedirect = useCallback(async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    if (!isFirebaseConfigured || !auth) {
      setAuthError('Unable to sign in right now. Please contact support.');
      return;
    }
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      const formatted = formatAuthError(err);
      setAuthErrorCode(formatted.code || null);
      setAuthError(formatted.message);
    }
  }, []);

  const signOutAdmin = useCallback(async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    if (!auth) return;
    await firebaseSignOut(auth);
  }, []);

  const addBackupAdminEmail = useCallback(
    async (rawEmail: string, label?: string) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      const canManage = isOwner || (primaryDelisted && isAdmin);
      if (!canManage || !user?.email) {
        throw new Error('Only the active owner or an authorized backup admin (while primary is delisted) can add backup sign-in accounts.');
      }
      const normalized = rawEmail.trim().toLowerCase();
      if (!EMAIL_KEY_REGEX.test(normalized)) {
        throw new Error('Please enter a valid email address.');
      }
      if (normalized === ADMIN_EMAIL.toLowerCase()) {
        throw new Error('The primary owner email is managed through the Primary Owner Status card below.');
      }
      const path = `backupAdmins/${normalized}`;
      try {
        await setDoc(doc(db, 'backupAdmins', normalized), {
          email: normalized,
          label: (label ?? '').trim().slice(0, 80),
          addedBy: user.email.trim().toLowerCase().slice(0, 160),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path, isOwner || isAdmin);
      }
    },
    [isOwner, primaryDelisted, isAdmin, user?.email]
  );

  const removeBackupAdminEmail = useCallback(
    async (emailKey: string) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      const canManage = isOwner || (primaryDelisted && isAdmin);
      if (!canManage) return;
      if (primaryDelisted && backupAdmins.length <= 1) {
        throw new Error('Cannot revoke the last remaining backup email while the primary owner email is delisted.');
      }
      const normalized = emailKey.trim().toLowerCase();
      try {
        await deleteDoc(doc(db, 'backupAdmins', normalized));
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.DELETE,
          `backupAdmins/${normalized}`,
          isOwner || isAdmin
        );
      }
    },
    [isOwner, primaryDelisted, isAdmin, backupAdmins.length]
  );

  const delistPrimaryOwner = useCallback(
    async (code: string) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isOwner || !user?.email) {
        throw new Error('Only the active primary owner can delist this email.');
      }
      if (backupAdmins.length === 0) {
        throw new Error('Add at least one authorized backup email first so Studio CMS remains accessible.');
      }
      const trimmedCode = code.trim();
      if (trimmedCode.length < MIN_SECURITY_CODE_LENGTH) {
        throw new Error('Security code must be at least 6 characters.');
      }
      const ref = doc(db, 'accessConfig', 'primaryOwner');
      try {
        const snap = await getDoc(ref);
        const existingHash = snap.exists() ? (snap.data() as PrimaryOwnerConfig).codeHash : undefined;
        const providedHash = await sha256Hex(trimmedCode);

        if (existingHash && providedHash !== existingHash) {
          throw new Error('Invalid security code. Enter the correct owner security code to delist.');
        }

        const effectiveHash = existingHash || providedHash;
        const actor = user.email.trim().toLowerCase().slice(0, 160);
        if (snap.exists()) {
          await updateDoc(ref, {
            delisted: true,
            codeHash: effectiveHash,
            updatedBy: actor,
            delistedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            primaryEmail: ADMIN_EMAIL.toLowerCase(),
            delisted: true,
            codeHash: effectiveHash,
            updatedBy: actor,
            delistedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setPrimaryDelisted(true);
        setIsOwner(false);
        setIsAdmin(false);
        setAuthError(
          `Primary owner email (${ADMIN_EMAIL}) has been delisted. Sign in with one of your authorized backup emails to continue managing Studio CMS or to re-list the primary email.`
        );
      } catch (error) {
        if (
          error instanceof Error &&
          (error.message.startsWith('Invalid security code') ||
            error.message.startsWith('Security code must'))
        ) {
          throw error;
        }
        handleFirestoreError(error, OperationType.WRITE, 'accessConfig/primaryOwner', isOwner);
      }
    },
    [isOwner, user?.email, backupAdmins.length]
  );

  const relistPrimaryOwner = useCallback(
    async (code: string) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isAdmin || !user?.email) {
        throw new Error('You must be signed in as an authorized administrator.');
      }
      const trimmedCode = code.trim();
      const ref = doc(db, 'accessConfig', 'primaryOwner');
      try {
        const snap = await getDoc(ref);
        const existingHash = snap.exists() ? (snap.data() as PrimaryOwnerConfig).codeHash : undefined;
        if (!existingHash) {
          throw new Error('No owner security code is configured. Use Forgot Code Recovery to generate a new code.');
        }
        const providedHash = await sha256Hex(trimmedCode);
        if (providedHash !== existingHash) {
          throw new Error('Invalid security code. Enter the correct owner security code to re-list.');
        }

        const actor = user.email.trim().toLowerCase().slice(0, 160);
        await updateDoc(ref, {
          delisted: false,
          updatedBy: actor,
          updatedAt: serverTimestamp(),
        });
        setPrimaryDelisted(false);
        if (actor === ADMIN_EMAIL.toLowerCase()) {
          setIsOwner(true);
        }
      } catch (error) {
        if (
          error instanceof Error &&
          (error.message.startsWith('Invalid security code') ||
            error.message.startsWith('No owner security code'))
        ) {
          throw error;
        }
        handleFirestoreError(error, OperationType.WRITE, 'accessConfig/primaryOwner', isAdmin);
      }
    },
    [isAdmin, user?.email]
  );

  const requestCodeRecovery = useCallback(
    async (targetEmail: string) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      const canManage = isOwner || (primaryDelisted && isAdmin);
      if (!canManage || !user?.email) {
        throw new Error('Only an authorized owner or backup administrator can recover the security code.');
      }
      const normalizedTarget = targetEmail.trim().toLowerCase();
      const allowedTargets = [
        ADMIN_EMAIL.toLowerCase(),
        ...backupAdmins.map((b) => b.email.trim().toLowerCase()),
      ];
      if (!EMAIL_KEY_REGEX.test(normalizedTarget) || !allowedTargets.includes(normalizedTarget)) {
        throw new Error('Please choose the primary email or an authorized backup email.');
      }

      const freshRecoveryCode = generateRecoverySecurityCode();
      const freshCodeHash = await sha256Hex(freshRecoveryCode);

      const ref = doc(db, 'accessConfig', 'primaryOwner');
      const actor = user.email.trim().toLowerCase().slice(0, 160);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            codeHash: freshCodeHash,
            lastRecoveryTarget: normalizedTarget,
            lastRecoveryAt: serverTimestamp(),
            updatedBy: actor,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            primaryEmail: ADMIN_EMAIL.toLowerCase(),
            delisted: primaryDelisted,
            codeHash: freshCodeHash,
            lastRecoveryTarget: normalizedTarget,
            lastRecoveryAt: serverTimestamp(),
            updatedBy: actor,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          'accessConfig/primaryOwner',
          isOwner || isAdmin
        );
      }

      return { targetEmail: normalizedTarget, code: freshRecoveryCode };
    },
    [isOwner, primaryDelisted, isAdmin, user?.email, backupAdmins]
  );

  const seedInitialContent = useCallback(async () => {
    if (!isAdmin || !isFirebaseConfigured || !db) return;
    const database = db;
    try {
      const batch = writeBatch(database);
      const existingProjects = await getDocs(collection(database, 'projects'));
      if (existingProjects.empty) {
        DEFAULT_PROJECTS.forEach((proj) => {
          const ref = doc(database, 'projects', proj.id);
          const { id: _id, ...rest } = proj;
          batch.set(ref, {
            ...rest,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      }

      const existingCats = await getDocs(collection(database, 'categories'));
      if (existingCats.empty) {
        DEFAULT_CATEGORIES.forEach((cat) => {
          const ref = doc(database, 'categories', cat.id);
          const { id: _id, ...rest } = cat;
          batch.set(ref, {
            ...rest,
            updatedAt: serverTimestamp(),
          });
        });
      }

      const existingServices = await getDocs(collection(database, 'services'));
      if (existingServices.empty) {
        DEFAULT_SERVICES.forEach((srv) => {
          const ref = doc(database, 'services', srv.id);
          const { id: _id, ...rest } = srv;
          batch.set(ref, {
            ...rest,
            updatedAt: serverTimestamp(),
          });
        });
      }

      const existingTestimonials = await getDocs(collection(database, 'testimonials'));
      if (existingTestimonials.empty) {
        DEFAULT_TESTIMONIALS.forEach((item) => {
          const ref = doc(database, 'testimonials', item.id);
          const { id: _id, ...rest } = item;
          batch.set(ref, {
            ...rest,
            updatedAt: serverTimestamp(),
          });
        });
      }

      const existingSite = await getDocs(collection(database, 'siteContent'));
      const existingIds = new Set(existingSite.docs.map((d) => d.id));
      if (!existingIds.has('home')) {
        batch.set(doc(database, 'siteContent', 'home'), {
          ...DEFAULT_HOME_CONTENT,
          updatedAt: serverTimestamp(),
        });
      }
      if (!existingIds.has('about')) {
        batch.set(doc(database, 'siteContent', 'about'), {
          ...DEFAULT_ABOUT_CONTENT,
          updatedAt: serverTimestamp(),
        });
      }
      if (!existingIds.has('contact')) {
        batch.set(doc(database, 'siteContent', 'contact'), {
          ...DEFAULT_CONTACT_CONTENT,
          updatedAt: serverTimestamp(),
        });
      }
      if (!existingIds.has('settings')) {
        batch.set(doc(database, 'siteContent', 'settings'), {
          ...DEFAULT_SETTINGS_CONTENT,
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setHasFirestoreContent(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seedInitialContent', isAdmin);
    }
  }, [isAdmin]);

  const saveProject = useCallback(
    async (project: Omit<ProjectItem, 'createdAt' | 'updatedAt'>, isNew: boolean) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isAdmin || !user) {
        throw new Error('Unauthorized: Studio admin authentication required.');
      }

      const { id, ...fields } = project;
      const safeTitle = fields.title.trim().slice(0, 160);
      const safeShortDescription = fields.shortDescription.trim().slice(0, 400);
      if (!safeTitle) {
        throw new Error('Project Title is required.');
      }
      if (!safeShortDescription) {
        throw new Error('Short Gallery Description is required.');
      }

      const rawCoverUrl = (fields.coverImageUrl ?? '').trim();
      const safeCoverUrl = sanitizeImageUrl(rawCoverUrl).slice(0, 2000);
      if (rawCoverUrl && !safeCoverUrl) {
        throw new Error('Cover Image URL must start with https://, http://, or /.');
      }

      const cleanedSlug = fields.slug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/(^-|-$)/g, '')
        .slice(0, 160);
      const titleSlug = safeTitle
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/(^-|-$)/g, '')
        .slice(0, 160);
      const idSlug = id
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/(^-|-$)/g, '')
        .slice(0, 160);
      const safeSlug = cleanedSlug || titleSlug || idSlug || `project-${Date.now()}`;

      const safeCategoryId =
        fields.categoryId
          .trim()
          .replace(/[^a-zA-Z0-9_-]/g, '-')
          .slice(0, 128) || 'brand-identity';
      const safeCategoryName = fields.categoryName.trim().slice(0, 120) || 'Brand Identity';
      const safeYear = fields.year.trim().slice(0, 20) || String(new Date().getFullYear());

      const sanitized = {
        title: safeTitle,
        slug: safeSlug,
        client: (fields.client ?? '').trim().slice(0, 120),
        categoryId: safeCategoryId,
        categoryName: safeCategoryName,
        year: safeYear,
        shortDescription: safeShortDescription,
        overview: (fields.overview ?? '').trim().slice(0, 3000),
        objectives: (fields.objectives ?? '').trim().slice(0, 2500),
        creativeDirection: (fields.creativeDirection ?? '').trim().slice(0, 2500),
        designStrategy: (fields.designStrategy ?? '').trim().slice(0, 2500),
        logoNotes: (fields.logoNotes ?? '').trim().slice(0, 1500),
        typographyNotes: (fields.typographyNotes ?? '').trim().slice(0, 1500),
        brandApplications: (fields.brandApplications ?? '').trim().slice(0, 2000),
        colorPalette: (fields.colorPalette ?? [])
          .map((c) => c.trim().slice(0, 60))
          .filter(Boolean)
          .slice(0, 8),
        coverImageUrl: safeCoverUrl,
        galleryItems: (fields.galleryItems ?? [])
          .map((item) => ({
            url: sanitizeImageUrl(item.url).slice(0, 2000),
            caption: (item.caption ?? '').trim().slice(0, 300),
          }))
          .filter((item) => Boolean(item.url))
          .slice(0, 16),
        performanceMetrics: (fields.performanceMetrics ?? [])
          .filter((m) => m.label.trim().length > 0)
          .slice(0, 8)
          .map((m) => ({
            label: m.label.trim().slice(0, 40),
            score: Math.max(0, Math.min(100, Number.isFinite(Number(m.score)) ? Number(m.score) : 0)),
            unit: (m.unit ?? '%').trim().slice(0, 16),
          })),
        status: fields.status,
        featured: Boolean(fields.featured),
        sortOrder: Number.isFinite(Number(fields.sortOrder)) ? Number(fields.sortOrder) : 0,
      };

      if (hasAnyDangerousMarkup(sanitized)) {
        throw new Error('Project fields cannot contain HTML script, iframe, or event-handler code.');
      }

      const path = `projects/${id}`;
      try {
        const ref = doc(db, 'projects', id);
        if (isNew) {
          await setDoc(ref, {
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            ...sanitized,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path, isAdmin);
      }
    },
    [isAdmin, user]
  );

  const deleteProject = useCallback(
    async (id: string) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isAdmin || !user) {
        throw new Error('Unauthorized: Studio admin authentication required.');
      }
      try {
        await deleteDoc(doc(db, 'projects', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `projects/${id}`, isAdmin);
      }
    },
    [isAdmin, user]
  );

  const saveCategory = useCallback(
    async (category: Omit<CategoryItem, 'updatedAt'>) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isAdmin || !user) {
        throw new Error('Unauthorized: Studio admin authentication required.');
      }

      const safeName = category.name.trim().slice(0, 80);
      if (!safeName) {
        throw new Error('Category Name is required.');
      }

      const cleanedSlug = category.slug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/(^-|-$)/g, '')
        .slice(0, 80);
      const nameSlug = safeName
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/(^-|-$)/g, '')
        .slice(0, 80);
      const idSlug = category.id
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/(^-|-$)/g, '')
        .slice(0, 80);

      const sanitized = {
        name: safeName,
        slug: cleanedSlug || nameSlug || idSlug || `cat-${Date.now()}`,
        description: (category.description ?? '').trim().slice(0, 300),
        sortOrder: Number.isFinite(Number(category.sortOrder)) ? Number(category.sortOrder) : 0,
      };

      if (hasAnyDangerousMarkup(sanitized)) {
        throw new Error('Category fields cannot contain HTML script, iframe, or event-handler code.');
      }

      const path = `categories/${category.id}`;
      try {
        const ref = doc(db, 'categories', category.id);
        await setDoc(
          ref,
          {
            ...sanitized,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path, isAdmin);
      }
    },
    [isAdmin, user]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isAdmin || !user) {
        throw new Error('Unauthorized: Studio admin authentication required.');
      }
      try {
        await deleteDoc(doc(db, 'categories', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `categories/${id}`, isAdmin);
      }
    },
    [isAdmin, user]
  );

  const saveService = useCallback(
    async (service: Omit<ServiceItem, 'updatedAt'>) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isAdmin || !user) {
        throw new Error('Unauthorized: Studio admin authentication required.');
      }

      const safeTitle = service.title.trim().slice(0, 120);
      const safeDescription = service.description.trim().slice(0, 1200);
      if (!safeTitle || !safeDescription) {
        throw new Error('Service Title and Description are required.');
      }

      const rawImageUrl = (service.imageUrl ?? '').trim();
      const safeImageUrl = sanitizeImageUrl(rawImageUrl).slice(0, 2000);
      if (rawImageUrl && !safeImageUrl) {
        throw new Error('Service Visual URL must start with https://, http://, or /.');
      }

      const sanitized = {
        title: safeTitle,
        description: safeDescription,
        imageUrl: safeImageUrl,
        iconName: (service.iconName ?? 'Layers').trim().slice(0, 60),
        sortOrder: Number.isFinite(Number(service.sortOrder)) ? Number(service.sortOrder) : 0,
        visible: Boolean(service.visible),
      };

      if (hasAnyDangerousMarkup(sanitized)) {
        throw new Error('Service fields cannot contain HTML script, iframe, or event-handler code.');
      }

      const path = `services/${service.id}`;
      try {
        const ref = doc(db, 'services', service.id);
        await setDoc(
          ref,
          {
            ...sanitized,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path, isAdmin);
      }
    },
    [isAdmin, user]
  );

  const deleteService = useCallback(
    async (id: string) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isAdmin || !user) {
        throw new Error('Unauthorized: Studio admin authentication required.');
      }
      try {
        await deleteDoc(doc(db, 'services', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `services/${id}`, isAdmin);
      }
    },
    [isAdmin, user]
  );

  const saveTestimonial = useCallback(
    async (testimonial: Omit<TestimonialItem, 'updatedAt'>) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isAdmin || !user) {
        throw new Error('Unauthorized: Studio admin authentication required.');
      }

      const safeQuote = testimonial.quote.trim().slice(0, 600);
      const safeAuthorName = testimonial.authorName.trim().slice(0, 100);
      const safeAuthorRole = testimonial.authorRole.trim().slice(0, 120);
      if (safeQuote.length < 10) {
        throw new Error('Quote must be at least 10 characters long.');
      }
      if (!safeAuthorName || !safeAuthorRole) {
        throw new Error('Author name and role are required.');
      }

      const sanitized = {
        quote: safeQuote,
        authorName: safeAuthorName,
        authorRole: safeAuthorRole,
        company: (testimonial.company ?? '').trim().slice(0, 120),
        projectTitle: (testimonial.projectTitle ?? '').trim().slice(0, 120),
        sortOrder: Number.isFinite(Number(testimonial.sortOrder)) ? Number(testimonial.sortOrder) : 0,
        visible: Boolean(testimonial.visible),
      };

      if (hasAnyDangerousMarkup(sanitized)) {
        throw new Error(
          'Testimonial fields cannot contain HTML script, iframe, or event-handler code.'
        );
      }

      const path = `testimonials/${testimonial.id}`;
      try {
        const ref = doc(db, 'testimonials', testimonial.id);
        await setDoc(
          ref,
          {
            ...sanitized,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path, isAdmin);
      }
    },
    [isAdmin, user]
  );

  const deleteTestimonial = useCallback(
    async (id: string) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isAdmin || !user) {
        throw new Error('Unauthorized: Studio admin authentication required.');
      }
      try {
        await deleteDoc(doc(db, 'testimonials', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `testimonials/${id}`, isAdmin);
      }
    },
    [isAdmin, user]
  );

  const saveSiteContent = useCallback(
    async (
      docId: 'home' | 'about' | 'contact' | 'settings',
      data: HomeContent | AboutContent | ContactContent | SettingsContent
    ) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isAdmin || !user) {
        throw new Error('Unauthorized: Studio admin authentication required.');
      }

      const allowedKeys = new Set(ALLOWED_SITE_CONTENT_KEYS[docId]);
      const cleanData = Object.fromEntries(
        Object.entries(data).filter(([k, v]) => v !== undefined && allowedKeys.has(k))
      ) as Record<string, unknown>;

      if (docId === 'home' && typeof cleanData.logoUrl === 'string') {
        const raw = cleanData.logoUrl.trim();
        const safe = sanitizeImageUrl(raw).slice(0, 2000);
        if (raw && !safe) {
          throw new Error('Logo URL must start with https://, http://, or /.');
        }
        cleanData.logoUrl = safe;
      }
      if (docId === 'about' && typeof cleanData.profilePhotoUrl === 'string') {
        const raw = cleanData.profilePhotoUrl.trim();
        const safe = sanitizeImageUrl(raw).slice(0, 2000);
        if (raw && !safe) {
          throw new Error('Portrait Image URL must start with https://, http://, or /.');
        }
        cleanData.profilePhotoUrl = safe;
      }
      if (docId === 'contact') {
        for (const [key, label] of [
          ['linkedin', 'LinkedIn URL'],
          ['behance', 'Behance URL'],
          ['instagram', 'Instagram URL'],
        ] as const) {
          if (typeof cleanData[key] === 'string') {
            const raw = (cleanData[key] as string).trim();
            const safe = sanitizeHref(raw).slice(0, 300);
            if (raw && !safe) {
              throw new Error(`${label} must be a valid URL starting with https:// or http://.`);
            }
            cleanData[key] = safe;
          }
        }
        if (Array.isArray(cleanData.otherLinks)) {
          cleanData.otherLinks = cleanData.otherLinks
            .map((l: { label?: string; url?: string }) => ({
              label: (l.label ?? '').trim().slice(0, 60),
              url: sanitizeHref(l.url).slice(0, 300),
            }))
            .filter((l: { label: string; url: string }) => Boolean(l.label && l.url))
            .slice(0, 8);
        }
      }
      if (docId === 'settings') {
        if (typeof cleanData.logoUrl === 'string') {
          const raw = cleanData.logoUrl.trim();
          const safe = sanitizeImageUrl(raw).slice(0, 2000);
          if (raw && !safe) {
            throw new Error('Brand Logo URL must start with https://, http://, or /.');
          }
          cleanData.logoUrl = safe;
        }
        if (typeof cleanData.ogImage === 'string') {
          const raw = cleanData.ogImage.trim();
          const safe = sanitizeImageUrl(raw).slice(0, 2000);
          if (raw && !safe) {
            throw new Error('Open Graph Image URL must start with https://, http://, or /.');
          }
          cleanData.ogImage = safe;
        }
      }

      if (hasAnyDangerousMarkup(cleanData)) {
        throw new Error('Content fields cannot contain HTML script, iframe, or event-handler code.');
      }

      const path = `siteContent/${docId}`;
      try {
        const ref = doc(db, 'siteContent', docId);
        await setDoc(ref, {
          ...cleanData,
          docType: docId,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path, isAdmin);
      }
    },
    [isAdmin, user]
  );

  const saveMediaRecord = useCallback(
    async (asset: Omit<MediaAssetItem, 'createdAt'>) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isAdmin || !user) {
        throw new Error('Unauthorized: Studio admin authentication required.');
      }
      const { id, ...rest } = asset;
      const safeUrl = sanitizeImageUrl(rest.url).slice(0, 2000);
      if (!safeUrl) {
        throw new Error('Media asset must have a valid image URL.');
      }
      const sanitized = {
        name: (rest.name.trim() || 'image').slice(0, 180),
        url: safeUrl,
        storagePath: (rest.storagePath ?? '').trim().slice(0, 500),
        mimeType: rest.mimeType.trim().slice(0, 100),
        sizeBytes:
          Number.isFinite(Number(rest.sizeBytes)) && Number(rest.sizeBytes) > 0
            ? Number(rest.sizeBytes)
            : 1,
        alt: (rest.alt ?? '').trim().slice(0, 300),
        folder: (rest.folder ?? 'General').trim().slice(0, 80),
        uploadedBy: user.uid,
      };
      if (hasAnyDangerousMarkup(sanitized)) {
        throw new Error('Media metadata cannot contain HTML script or event-handler code.');
      }

      const path = `media/${id}`;
      try {
        await setDoc(doc(db, 'media', id), {
          ...sanitized,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path, isAdmin);
      }
    },
    [isAdmin, user]
  );

  const deleteMediaRecord = useCallback(
    async (id: string) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isAdmin || !user) {
        throw new Error('Unauthorized: Studio admin authentication required.');
      }
      try {
        await deleteDoc(doc(db, 'media', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `media/${id}`, isAdmin);
      }
    },
    [isAdmin, user]
  );

  const submitEnquiry = useCallback(
    async (payload: {
      name: string;
      email: string;
      projectType: string;
      budgetRange: string;
      description: string;
    }) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error(
          'Unable to submit the enquiry form right now. Please reach out directly via email or WhatsApp.'
        );
      }
      if (
        containsDangerousMarkup(payload.name) ||
        containsDangerousMarkup(payload.email) ||
        containsDangerousMarkup(payload.projectType) ||
        containsDangerousMarkup(payload.budgetRange) ||
        containsDangerousMarkup(payload.description)
      ) {
        throw new Error('Form fields cannot contain HTML tags or script code.');
      }
      const id = `enq-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const path = `enquiries/${id}`;
      try {
        await setDoc(doc(db, 'enquiries', id), {
          name: sanitizePlainText(payload.name).trim().slice(0, 120),
          email: sanitizePlainText(payload.email).trim().slice(0, 160),
          projectType: sanitizePlainText(payload.projectType).trim().slice(0, 120),
          budgetRange: sanitizePlainText(payload.budgetRange).trim().slice(0, 120),
          description: sanitizePlainText(payload.description).trim().slice(0, 3000),
          status: 'new',
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    []
  );

  const updateEnquiryStatus = useCallback(
    async (id: string, status: 'new' | 'reviewed' | 'archived') => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isAdmin || !user) {
        throw new Error('Unauthorized: Studio admin authentication required.');
      }
      try {
        await updateDoc(doc(db, 'enquiries', id), { status });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `enquiries/${id}`, isAdmin);
      }
    },
    [isAdmin, user]
  );

  const deleteEnquiry = useCallback(
    async (id: string) => {
      if (!isFirebaseConfigured || !db) {
        throw new Error('Studio CMS database is not connected in this environment.');
      }
      if (!isAdmin || !user) {
        throw new Error('Unauthorized: Studio admin authentication required.');
      }
      try {
        await deleteDoc(doc(db, 'enquiries', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `enquiries/${id}`, isAdmin);
      }
    },
    [isAdmin, user]
  );

  const needsInitialSeed =
    !loading &&
    (!hasFirestoreContent ||
      (firestoreCategories.length === 0 && firestoreServices.length === 0 && !firestoreHome));

  // Merge Firestore live records with initial showcase defaults if Firestore hasn't been seeded yet
  const projects = useMemo(
    () => (hasFirestoreContent || isAdmin ? firestoreProjects : DEFAULT_PROJECTS),
    [hasFirestoreContent, isAdmin, firestoreProjects]
  );

  const publishedProjects = useMemo(
    () => projects.filter((p) => p.status === 'published'),
    [projects]
  );

  const featuredProjects = useMemo(
    () => publishedProjects.filter((p) => p.featured),
    [publishedProjects]
  );

  const categories = useMemo(
    () => (firestoreCategories.length > 0 ? firestoreCategories : DEFAULT_CATEGORIES),
    [firestoreCategories]
  );

  const services = useMemo(
    () => (firestoreServices.length > 0 ? firestoreServices : DEFAULT_SERVICES),
    [firestoreServices]
  );

  const visibleServices = useMemo(
    () => services.filter((s) => s.visible),
    [services]
  );

  const testimonials = useMemo(
    () =>
      firestoreTestimonials.length > 0 || (hasFirestoreContent && isAdmin)
        ? firestoreTestimonials
        : DEFAULT_TESTIMONIALS,
    [firestoreTestimonials, hasFirestoreContent, isAdmin]
  );

  const visibleTestimonials = useMemo(
    () => testimonials.filter((t) => t.visible),
    [testimonials]
  );

  const homeContent = useMemo<HomeContent>(() => {
    if (!firestoreHome) return DEFAULT_HOME_CONTENT;
    return {
      ...firestoreHome,
      brandName:
        !firestoreHome.brandName || firestoreHome.brandName === 'Kaelen Voss'
          ? 'Temple Sylvester'
          : firestoreHome.brandName,
      studioName: firestoreHome.studioName || DEFAULT_HOME_CONTENT.studioName,
      logoUrl: firestoreHome.logoUrl || DEFAULT_BRAND_LOGO_URL,
    };
  }, [firestoreHome]);

  const aboutContent = useMemo<AboutContent>(() => {
    if (!firestoreAbout) return DEFAULT_ABOUT_CONTENT;
    const savedPhoto = firestoreAbout.profilePhotoUrl?.trim() ?? '';
    const resolvedPhoto =
      !savedPhoto || savedPhoto.includes('designer_studio_portrait')
        ? DEFAULT_ABOUT_PHOTO_URL
        : savedPhoto;

    return {
      ...firestoreAbout,
      fullName:
        !firestoreAbout.fullName || firestoreAbout.fullName === 'Kaelen Voss'
          ? 'Temple Sylvester'
          : firestoreAbout.fullName,
      profilePhotoUrl: resolvedPhoto,
    };
  }, [firestoreAbout]);

  const contactContent = firestoreContact ?? DEFAULT_CONTACT_CONTENT;

  const settingsContent = useMemo<SettingsContent>(() => {
    if (!firestoreSettings) return DEFAULT_SETTINGS_CONTENT;
    return {
      ...firestoreSettings,
      brandName:
        !firestoreSettings.brandName || firestoreSettings.brandName === 'Kaelen Voss'
          ? 'Temple Sylvester'
          : firestoreSettings.brandName,
      studioName: firestoreSettings.studioName || DEFAULT_SETTINGS_CONTENT.studioName,
      logoUrl: firestoreSettings.logoUrl || DEFAULT_BRAND_LOGO_URL,
      seoTitle: firestoreSettings.seoTitle?.includes('Kaelen Voss')
        ? DEFAULT_SETTINGS_CONTENT.seoTitle
        : firestoreSettings.seoTitle || DEFAULT_SETTINGS_CONTENT.seoTitle,
      seoDescription:
        firestoreSettings.seoDescription || DEFAULT_SETTINGS_CONTENT.seoDescription,
      ogImage: firestoreSettings.ogImage || DEFAULT_OG_IMAGE_URL,
      ogSiteName: firestoreSettings.ogSiteName || DEFAULT_SETTINGS_CONTENT.ogSiteName,
      twitterCard: firestoreSettings.twitterCard || DEFAULT_SETTINGS_CONTENT.twitterCard,
    };
  }, [firestoreSettings]);

  const value: PortfolioContextValue = {
    user,
    authReady,
    isAdmin,
    isOwner,
    primaryDelisted,
    ownerConfig,
    authError,
    authErrorCode,
    signInAdmin,
    signInAdminWithRedirect,
    signOutAdmin,
    backupAdmins,
    addBackupAdminEmail,
    removeBackupAdminEmail,
    delistPrimaryOwner,
    relistPrimaryOwner,
    requestCodeRecovery,
    loading,
    hasFirestoreContent,
    needsInitialSeed,
    projects,
    publishedProjects,
    featuredProjects,
    categories,
    services,
    visibleServices,
    testimonials,
    visibleTestimonials,
    homeContent,
    aboutContent,
    contactContent,
    settingsContent,
    mediaAssets,
    enquiries,
    seedInitialContent,
    saveProject,
    deleteProject,
    saveCategory,
    deleteCategory,
    saveService,
    deleteService,
    saveTestimonial,
    deleteTestimonial,
    saveSiteContent,
    saveMediaRecord,
    deleteMediaRecord,
    submitEnquiry,
    updateEnquiryStatus,
    deleteEnquiry,
  };

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
};

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used within PortfolioProvider');
  return ctx;
}
