export type ProjectStatus = 'draft' | 'published';

export interface GalleryItem {
  url: string;
  caption?: string;
}

export interface PerformanceMetric {
  label: string;
  score: number;
  unit?: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  slug: string;
  client?: string;
  categoryId: string;
  categoryName: string;
  year: string;
  shortDescription: string;
  overview?: string;
  objectives?: string;
  creativeDirection?: string;
  designStrategy?: string;
  logoNotes?: string;
  typographyNotes?: string;
  brandApplications?: string;
  colorPalette?: string[];
  coverImageUrl?: string;
  galleryItems?: GalleryItem[];
  performanceMetrics?: PerformanceMetric[];
  status: ProjectStatus;
  featured: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  iconName?: string;
  sortOrder: number;
  visible: boolean;
  updatedAt?: unknown;
}

export interface HomeContent {
  docType: 'home';
  brandName: string;
  studioName?: string;
  logoUrl?: string;
  headline: string;
  introduction: string;
  navSelectedDesc: string;
  navServicesDesc: string;
  navAboutDesc: string;
  navContactDesc: string;
  footerText: string;
  updatedAt?: unknown;
}

export interface AboutContent {
  docType: 'about';
  fullName: string;
  roleTitle: string;
  profilePhotoUrl: string;
  aboutIntro: string;
  biography: string;
  philosophy: string;
  experience: string[];
  skills: string[];
  tools: string[];
  location: string;
  availability: string;
  updatedAt?: unknown;
}

export interface SocialLinkItem {
  label: string;
  url: string;
}

export interface ContactContent {
  docType: 'contact';
  email: string;
  whatsapp: string;
  linkedin: string;
  behance: string;
  instagram: string;
  otherLinks: SocialLinkItem[];
  updatedAt?: unknown;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  authorName: string;
  authorRole: string;
  company?: string;
  projectTitle?: string;
  sortOrder: number;
  visible: boolean;
  updatedAt?: unknown;
}

export interface SettingsContent {
  docType: 'settings';
  brandName: string;
  studioName?: string;
  logoUrl?: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords?: string;
  ogImage?: string;
  ogSiteName?: string;
  twitterCard?: 'summary_large_image' | 'summary';
  projectsSeoTitle?: string;
  projectsSeoDescription?: string;
  servicesSeoTitle?: string;
  servicesSeoDescription?: string;
  aboutSeoTitle?: string;
  aboutSeoDescription?: string;
  contactSeoTitle?: string;
  contactSeoDescription?: string;
  updatedAt?: unknown;
}

export interface BackupAdminItem {
  id: string;
  email: string;
  label?: string;
  addedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MediaAssetItem {
  id: string;
  name: string;
  url: string;
  storagePath?: string;
  mimeType: string;
  sizeBytes: number;
  alt?: string;
  folder?: string;
  uploadedBy: string;
  createdAt?: unknown;
}

export interface EnquiryItem {
  id: string;
  name: string;
  email: string;
  projectType: string;
  budgetRange: string;
  description: string;
  status: 'new' | 'reviewed' | 'archived';
  createdAt?: unknown;
}

export interface PrimaryOwnerConfig {
  primaryEmail: string;
  delisted: boolean;
  codeHash?: string;
  updatedBy?: string;
  delistedAt?: unknown;
  lastRecoveryTarget?: string;
  lastRecoveryAt?: unknown;
  updatedAt?: unknown;
}
