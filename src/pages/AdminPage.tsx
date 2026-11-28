import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Check,
  Copy,
  Database,
  ExternalLink,
  FileText,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  Quote,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Tags,
  User,
  X,
} from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { AdminBackupAccess } from '../components/admin/AdminBackupAccess';
import { AdminCategories } from '../components/admin/AdminCategories';
import {
  AdminAboutEditor,
  AdminContactEditor,
  AdminSettingsEditor,
  AdminWebsiteContentEditor,
} from '../components/admin/AdminContentEditors';
import { AdminMediaLibrary } from '../components/admin/AdminMediaLibrary';
import { AdminProjects } from '../components/admin/AdminProjects';
import { AdminSeoManager } from '../components/admin/AdminSeoManager';
import { AdminServices } from '../components/admin/AdminServices';
import { AdminTestimonials } from '../components/admin/AdminTestimonials';
import { usePortfolio } from '../context/PortfolioContext';
import { ADMIN_EMAIL, FIREBASE_PROJECT_ID, isFirebaseConfigured } from '../firebase';

type AdminTab =
  | 'overview'
  | 'projects'
  | 'categories'
  | 'media'
  | 'services'
  | 'testimonials'
  | 'about'
  | 'contact'
  | 'content'
  | 'seo'
  | 'settings'
  | 'access';

export const AdminPage: React.FC = () => {
  const {
    user,
    authReady,
    isAdmin,
    isOwner,
    primaryDelisted,
    authError,
    authErrorCode,
    signInAdmin,
    signInAdminWithRedirect,
    signOutAdmin,
    projects,
    publishedProjects,
    featuredProjects,
    services,
    testimonials,
    enquiries,
    backupAdmins,
    hasFirestoreContent,
    seedInitialContent,
  } = usePortfolio();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [copiedHost, setCopiedHost] = useState(false);
  const [copiedEnvKeys, setCopiedEnvKeys] = useState(false);

  if (!authReady) {
    return (
      <main className="min-h-[80vh] flex items-center justify-center p-6">
        <div className="w-8 h-8 rounded-full border-2 border-[#690000]/20 dark:border-white/15 border-t-[#AA0000] animate-spin" />
      </main>
    );
  }

  if (!user || !isAdmin) {
    return (
      <main className="min-h-[calc(100dvh-4rem)] flex items-center justify-center p-6">
        <SeoHead pageKey="admin" noIndex title="Studio Administrator Sign In" />
        <div className="max-w-md w-full bg-white dark:bg-[#170000] border border-[#690000]/20 dark:border-white/12 rounded-2xl p-8 space-y-6 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#690000]/12 dark:bg-[#690000]/25 border border-[#690000]/30 dark:border-[#AA0000]/40 flex items-center justify-center">
            <Lock className="w-5 h-5 text-[#AA0000] dark:text-[#E84848]" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#170000] dark:text-[#F7F2F2]">
              Studio Admin
            </h1>
            <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6] leading-relaxed">
              Sign in with an authorized studio Google account to access portfolio management and administrative tools.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[#AA0000]/12 border border-[#AA0000]/40 text-xs text-[#170000] dark:text-[#F7F2F2] space-y-2.5"
            >
              <p className="leading-relaxed">{authError}</p>

              {authErrorCode === 'auth/unauthorized-domain' && typeof window !== 'undefined' && (
                <div className="pt-2 border-t border-[#AA0000]/25 space-y-2">
                  <div className="flex items-center justify-between gap-2 bg-white/80 dark:bg-[#100000] border border-[#690000]/20 dark:border-white/10 rounded px-2.5 py-1.5">
                    <span className="font-mono-tabular text-[11px] truncate select-all">
                      {window.location.hostname}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(window.location.hostname);
                        setCopiedHost(true);
                        window.setTimeout(() => setCopiedHost(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#AA0000] dark:text-[#E84848] shrink-0 cursor-pointer"
                    >
                      {copiedHost ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedHost ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <a
                    href={
                      FIREBASE_PROJECT_ID
                        ? `https://console.firebase.google.com/project/${encodeURIComponent(
                            FIREBASE_PROJECT_ID
                          )}/authentication/settings`
                        : 'https://console.firebase.google.com/'
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#AA0000] dark:text-[#E84848] hover:underline"
                  >
                    <span>Open Firebase Authorized Domains</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}

              {authErrorCode === 'auth/popup-blocked' && typeof window !== 'undefined' && (
                <div className="pt-2 border-t border-[#AA0000]/25 flex flex-wrap gap-2">
                  {window.self !== window.top ? (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#690000] hover:bg-[#AA0000] text-white text-[11px] font-semibold transition-colors"
                    >
                      <span>Open Admin in New Tab</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        setSigningIn(true);
                        try {
                          await signInAdminWithRedirect();
                        } finally {
                          setSigningIn(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#690000] hover:bg-[#AA0000] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      <span>Sign In via Page Redirect</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {!isFirebaseConfigured ? (
            <div className="space-y-4">
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="w-full py-3 bg-[#690000]/35 text-white/70 text-sm font-semibold rounded-lg cursor-not-allowed"
              >
                Sign In with Google (Firebase Not Connected)
              </button>

              <div
                role="status"
                className="p-4 rounded-lg bg-[#690000]/10 dark:bg-[#690000]/25 border border-[#690000]/25 dark:border-[#AA0000]/40 text-xs text-[#4D2D2D] dark:text-[#DCC8C8] space-y-3 leading-relaxed"
              >
                <p className="font-semibold text-[#170000] dark:text-[#F7F2F2]">
                  Add Firebase Environment Variables to activate Sign-In
                </p>
                <p>
                  Because API keys are kept out of GitHub for security, set these variables in your hosting dashboard (e.g. Vercel → Settings → Environment Variables), redeploy, and add this domain under Firebase Authentication → Authorized domains:
                </p>

                <div className="bg-white/80 dark:bg-[#100000] border border-[#690000]/20 dark:border-white/10 rounded p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[11px] text-[#170000] dark:text-[#F7F2F2]">
                      Required Environment Variables
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          [
                            'VITE_FIREBASE_API_KEY=',
                            'VITE_FIREBASE_AUTH_DOMAIN=',
                            'VITE_FIREBASE_PROJECT_ID=',
                            'VITE_FIREBASE_DATABASE_ID=',
                            'VITE_FIREBASE_STORAGE_BUCKET=',
                            'VITE_FIREBASE_APP_ID=',
                          ].join('\n')
                        );
                        setCopiedEnvKeys(true);
                        window.setTimeout(() => setCopiedEnvKeys(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#AA0000] dark:text-[#E84848] shrink-0 cursor-pointer"
                    >
                      {copiedEnvKeys ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedEnvKeys ? 'Copied' : 'Copy Names'}</span>
                    </button>
                  </div>
                  <p className="font-mono-tabular text-[11px] text-[#5E4A4A] dark:text-[#B8A6A6] break-all">
                    VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_DATABASE_ID, VITE_FIREBASE_STORAGE_BUCKET, VITE_FIREBASE_APP_ID (or single VITE_FIREBASE_CONFIG JSON)
                  </p>
                </div>

                {typeof window !== 'undefined' && (
                  <div className="flex items-center justify-between gap-2 bg-white/80 dark:bg-[#100000] border border-[#690000]/20 dark:border-white/10 rounded px-2.5 py-1.5">
                    <span className="font-mono-tabular text-[11px] text-[#170000] dark:text-[#F7F2F2] truncate select-all">
                      {window.location.hostname}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(window.location.hostname);
                        setCopiedHost(true);
                        window.setTimeout(() => setCopiedHost(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#AA0000] dark:text-[#E84848] shrink-0 cursor-pointer"
                    >
                      {copiedHost ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedHost ? 'Copied' : 'Copy Domain'}</span>
                    </button>
                  </div>
                )}

                <a
                  href="https://console.firebase.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#AA0000] dark:text-[#E84848] hover:underline"
                >
                  <span>Open Firebase Console</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ) : user && !isAdmin ? (
            <div className="space-y-3">
              <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
                Signed in as{' '}
                <span className="text-[#170000] dark:text-[#F7F2F2] font-mono-tabular">
                  {user.email}
                </span>
                , which does not have access to this portal.
              </p>
              <button
                type="button"
                onClick={signOutAdmin}
                className="w-full py-2.5 bg-[#FAF6F6] dark:bg-[#100000] hover:bg-[#690000]/10 border border-[#690000]/20 dark:border-white/15 text-sm font-medium text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer"
              >
                Sign Out &amp; Switch Account
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={signingIn}
                onClick={async () => {
                  setSigningIn(true);
                  try {
                    await signInAdmin();
                  } finally {
                    setSigningIn(false);
                  }
                }}
                className="w-full py-3 bg-[#690000] hover:bg-[#AA0000] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {signingIn ? 'Opening Google Sign-In...' : 'Sign In with Google'}
              </button>

              {typeof window !== 'undefined' && window.self === window.top && (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={async () => {
                    setSigningIn(true);
                    try {
                      await signInAdminWithRedirect();
                    } finally {
                      setSigningIn(false);
                    }
                  }}
                  className="w-full py-2 text-xs font-medium text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#AA0000] dark:hover:text-[#F7F2F2] transition-colors cursor-pointer"
                >
                  Pop-up blocked? Sign in with page redirect instead
                </button>
              )}
            </div>
          )}

          <div className="pt-2 border-t border-[#690000]/10 dark:border-white/10 text-center">
            <Link
              to="/"
              className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#AA0000] dark:hover:text-[#F7F2F2]"
            >
              Return to Public Portfolio
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const draftCount = projects.filter((p) => p.status === 'draft').length;
  const unreadEnquiries = enquiries.filter((e) => e.status === 'new').length;
  const showAccessTab = isOwner || primaryDelisted;

  const sidebarItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'categories', label: 'Categories', icon: Tags },
    { id: 'media', label: 'Media Library', icon: ImageIcon },
    { id: 'services', label: 'Services', icon: Briefcase },
    { id: 'testimonials', label: 'Testimonials', icon: Quote },
    { id: 'about', label: 'About Me', icon: User },
    { id: 'contact', label: 'Contact Information', icon: Mail },
    { id: 'content', label: 'Website Content', icon: FileText },
    { id: 'seo', label: 'SEO Manager', icon: Globe },
    { id: 'settings', label: 'Brand Logo & Settings', icon: Settings },
    ...(showAccessTab
      ? [{ id: 'access' as AdminTab, label: 'Google Auth & Backup', icon: ShieldCheck }]
      : []),
  ];

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedInitialContent();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)] flex flex-col lg:flex-row">
      <SeoHead pageKey="admin" noIndex title="Administrator Dashboard" />

      {/* Mobile Admin Header */}
      <div className="lg:hidden flex items-center justify-between px-6 py-3 bg-white dark:bg-[#170000] border-b border-[#690000]/15 dark:border-white/10">
        <span className="font-display text-sm font-semibold text-[#170000] dark:text-[#F7F2F2]">
          Studio CMS &middot; {sidebarItems.find((i) => i.id === activeTab)?.label}
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="p-2 text-[#170000] dark:text-[#F7F2F2] cursor-pointer"
          aria-label="Toggle admin sidebar"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } lg:block w-full lg:w-64 shrink-0 bg-white dark:bg-[#170000] border-r border-[#690000]/15 dark:border-white/10 p-4 flex flex-col justify-between`}
      >
        <div className="space-y-1">
          <div className="px-3 py-2 mb-3">
            <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
              Studio CMS
            </p>
            <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] truncate mt-0.5">{user.email}</p>
          </div>

          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#690000] text-white'
                    : 'text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-[#F7F2F2] hover:bg-[#690000]/8 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="pt-4 mt-6 border-t border-[#690000]/15 dark:border-white/10">
          <button
            type="button"
            onClick={signOutAdmin}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#AA0000] dark:hover:text-[#E84848] hover:bg-[#690000]/8 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 p-6 sm:p-8 lg:p-10 max-w-6xl w-full">
        {primaryDelisted && (
          <div className="mb-6 p-4 rounded-2xl bg-[#AA0000]/10 border border-[#AA0000]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-[#AA0000] dark:text-[#E84848] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#170000] dark:text-[#F7F2F2]">
                  Primary Owner Email ({ADMIN_EMAIL}) Is Delisted
                </p>
                <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
                  Studio CMS is operating via authorized backup access. Open Google Auth &amp; Backup to re-list the primary owner email or recover your security code.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('access')}
              className="px-4 py-2 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              Manage Access
            </button>
          </div>
        )}

        {!hasFirestoreContent && (
          <div className="mb-8 p-5 rounded-2xl bg-white dark:bg-[#170000] border border-[#AA0000]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-[#AA0000] dark:text-[#E84848] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#170000] dark:text-[#F7F2F2]">
                  Initialize Editable Portfolio Content in Firestore
                </p>
                <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-0.5">
                  Seed your starter projects, 8 categories, 8 services, and page copy into Firestore so every item can be edited, unpublished, or replaced directly.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeed}
              className="px-4 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              {seeding ? 'Initializing...' : 'Initialize Database Content'}
            </button>
          </div>
        )}

        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
                Studio Overview
              </h1>
              <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
                Live summary of portfolio content stored in Firestore.
              </p>
            </div>

            {/* Real Firestore Counts */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Total Projects', value: projects.length },
                { label: 'Published', value: publishedProjects.length },
                { label: 'Drafts', value: draftCount },
                { label: 'Featured', value: featuredProjects.length },
                { label: 'Total Services', value: services.length },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl p-5 space-y-2 shadow-sm"
                >
                  <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">{stat.label}</p>
                  <p className="font-display text-3xl font-bold font-mono-tabular text-[#170000] dark:text-[#F7F2F2]">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Recent Content & Quick Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl p-6 space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-[#170000] dark:text-[#F7F2F2]">
                    Recent Projects
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('projects')}
                    className="text-xs text-[#AA0000] dark:text-[#E84848] hover:underline cursor-pointer"
                  >
                    Manage all
                  </button>
                </div>
                {projects.length === 0 ? (
                  <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
                    No projects in Firestore yet. Initialize starter content above or create a new project.
                  </p>
                ) : (
                  <div className="divide-y divide-[#690000]/10 dark:divide-white/10">
                    {projects.slice(0, 5).map((p) => (
                      <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#170000] dark:text-[#F7F2F2] truncate">
                            {p.title}
                          </p>
                          <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
                            {p.categoryName} &middot; {p.year}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-medium ${
                            p.status === 'published'
                              ? 'text-[#170000] dark:text-[#F7F2F2]'
                              : 'text-[#AA0000] dark:text-[#E84848]'
                          }`}
                        >
                          {p.status === 'published' ? 'Published' : 'Draft'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl p-6 space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-[#170000] dark:text-[#F7F2F2]">
                    Recent Client Enquiries ({unreadEnquiries} New)
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('contact')}
                    className="text-xs text-[#AA0000] dark:text-[#E84848] hover:underline cursor-pointer"
                  >
                    Open inbox
                  </button>
                </div>
                {enquiries.length === 0 ? (
                  <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
                    Submitted project enquiries from the public Contact page will appear here.
                  </p>
                ) : (
                  <div className="divide-y divide-[#690000]/10 dark:divide-white/10">
                    {enquiries.slice(0, 5).map((enq) => (
                      <div key={enq.id} className="py-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-[#170000] dark:text-[#F7F2F2]">
                            {enq.name}
                          </p>
                          <span className="text-xs text-[#AA0000] dark:text-[#E84848] capitalize">
                            {enq.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] truncate">
                          {enq.projectType} &middot; {enq.budgetRange}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Brand & Access Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm">
                <div>
                  <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
                    Brand Identity
                  </p>
                  <p className="text-sm font-medium text-[#170000] dark:text-[#F7F2F2] mt-1">
                    Manage Studio Logo &amp; Wordmark
                  </p>
                  <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-0.5">
                    Upload or swap your brand logo manually without redeploying.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="px-4 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000] text-xs font-semibold text-[#170000] dark:text-[#F7F2F2] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Update Logo
                </button>
              </div>

              <div className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm">
                <div>
                  <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
                    Social Proof
                  </p>
                  <p className="text-sm font-medium text-[#170000] dark:text-[#F7F2F2] mt-1">
                    Client Testimonials ({testimonials.length})
                  </p>
                  <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-0.5">
                    Curate quotes featured in the HomePage horizontal carousel.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('testimonials')}
                  className="px-4 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000] text-xs font-semibold text-[#170000] dark:text-[#F7F2F2] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Manage Quotes
                </button>
              </div>

              <div className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm">
                <div>
                  <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
                    Search &amp; Social Cards
                  </p>
                  <p className="text-sm font-medium text-[#170000] dark:text-[#F7F2F2] mt-1">
                    SEO &amp; Open Graph Manager
                  </p>
                  <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-0.5">
                    Update meta titles, descriptions, and og:image tags live in Firestore.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('seo')}
                  className="px-4 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000] text-xs font-semibold text-[#170000] dark:text-[#F7F2F2] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open SEO Manager
                </button>
              </div>

              {showAccessTab && (
                <div className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm">
                  <div>
                    <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
                      Google Auth Privilege
                    </p>
                    <p className="text-sm font-medium text-[#170000] dark:text-[#F7F2F2] mt-1">
                      Backup Emails ({backupAdmins.length}) &amp; Owner Delist
                    </p>
                    <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-0.5">
                      Manage backup sign-in accounts, delist primary email with security code, or recover code.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('access')}
                    className="px-4 py-2 bg-[#690000] hover:bg-[#AA0000] text-xs font-semibold text-white rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Manage Access
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'projects' && <AdminProjects />}
        {activeTab === 'categories' && <AdminCategories />}
        {activeTab === 'media' && <AdminMediaLibrary />}
        {activeTab === 'services' && <AdminServices />}
        {activeTab === 'testimonials' && <AdminTestimonials />}
        {activeTab === 'about' && <AdminAboutEditor />}
        {activeTab === 'contact' && <AdminContactEditor />}
        {activeTab === 'content' && <AdminWebsiteContentEditor />}
        {activeTab === 'seo' && <AdminSeoManager />}
        {activeTab === 'settings' && <AdminSettingsEditor />}
        {activeTab === 'access' && <AdminBackupAccess />}
      </main>
    </div>
  );
};
