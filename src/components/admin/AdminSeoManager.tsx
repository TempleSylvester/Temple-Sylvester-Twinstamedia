import React, { useEffect, useState } from 'react';
import { Check, Globe, Image as ImageIcon, RotateCcw, Upload } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { DEFAULT_BRAND_LOGO_URL, DEFAULT_OG_IMAGE_URL } from '../../lib/seedDefaults';
import { uploadImageToStorage } from '../../lib/storageUpload';
import { sanitizeImageUrl } from '../../lib/urlSafety';
import { MediaPickerModal } from './MediaPickerModal';

function resolvePreviewImageUrl(rawUrl: string): string {
  const clean = sanitizeImageUrl(rawUrl);
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  if (typeof window === 'undefined') return clean;
  return `${window.location.origin}${clean.startsWith('/') ? clean : `/${clean}`}`;
}

const cardClass =
  'bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl p-6 shadow-sm';
const inputClass =
  'w-full px-3.5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]';

export const AdminSeoManager: React.FC = () => {
  const { settingsContent, saveSiteContent, saveMediaRecord, user } = usePortfolio();

  const [seoTitle, setSeoTitle] = useState(settingsContent.seoTitle);
  const [seoDescription, setSeoDescription] = useState(settingsContent.seoDescription);
  const [seoKeywords, setSeoKeywords] = useState(settingsContent.seoKeywords ?? '');
  const [ogImage, setOgImage] = useState(settingsContent.ogImage || DEFAULT_OG_IMAGE_URL);
  const [ogSiteName, setOgSiteName] = useState(
    settingsContent.ogSiteName || 'Twinstamedia — Temple Sylvester'
  );
  const [twitterCard, setTwitterCard] = useState<'summary_large_image' | 'summary'>(
    settingsContent.twitterCard || 'summary_large_image'
  );

  const [projectsSeoTitle, setProjectsSeoTitle] = useState(settingsContent.projectsSeoTitle ?? '');
  const [projectsSeoDescription, setProjectsSeoDescription] = useState(
    settingsContent.projectsSeoDescription ?? ''
  );
  const [servicesSeoTitle, setServicesSeoTitle] = useState(settingsContent.servicesSeoTitle ?? '');
  const [servicesSeoDescription, setServicesSeoDescription] = useState(
    settingsContent.servicesSeoDescription ?? ''
  );
  const [aboutSeoTitle, setAboutSeoTitle] = useState(settingsContent.aboutSeoTitle ?? '');
  const [aboutSeoDescription, setAboutSeoDescription] = useState(
    settingsContent.aboutSeoDescription ?? ''
  );
  const [contactSeoTitle, setContactSeoTitle] = useState(settingsContent.contactSeoTitle ?? '');
  const [contactSeoDescription, setContactSeoDescription] = useState(
    settingsContent.contactSeoDescription ?? ''
  );

  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploadingOg, setUploadingOg] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [ogPreviewError, setOgPreviewError] = useState(false);

  useEffect(() => {
    setSeoTitle(settingsContent.seoTitle);
    setSeoDescription(settingsContent.seoDescription);
    setSeoKeywords(settingsContent.seoKeywords ?? '');
    setOgImage(settingsContent.ogImage || DEFAULT_OG_IMAGE_URL);
    setOgSiteName(settingsContent.ogSiteName || 'Twinstamedia — Temple Sylvester');
    setTwitterCard(settingsContent.twitterCard || 'summary_large_image');
    setProjectsSeoTitle(settingsContent.projectsSeoTitle ?? '');
    setProjectsSeoDescription(settingsContent.projectsSeoDescription ?? '');
    setServicesSeoTitle(settingsContent.servicesSeoTitle ?? '');
    setServicesSeoDescription(settingsContent.servicesSeoDescription ?? '');
    setAboutSeoTitle(settingsContent.aboutSeoTitle ?? '');
    setAboutSeoDescription(settingsContent.aboutSeoDescription ?? '');
    setContactSeoTitle(settingsContent.contactSeoTitle ?? '');
    setContactSeoDescription(settingsContent.contactSeoDescription ?? '');
  }, [settingsContent]);

  useEffect(() => {
    setOgPreviewError(false);
  }, [ogImage]);

  const handleOgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) {
      setErrorMsg('Please sign in with an authorized studio account to upload images.');
      e.target.value = '';
      return;
    }
    setErrorMsg(null);
    setUploadingOg(true);
    setUploadProgress(0);
    try {
      const uploaded = await uploadImageToStorage(file, 'SEO', setUploadProgress);
      const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveMediaRecord({
        id,
        name: uploaded.name,
        url: uploaded.url,
        storagePath: uploaded.storagePath,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        alt: `${ogSiteName || settingsContent.brandName} Open Graph share banner`,
        folder: 'SEO',
        uploadedBy: user.uid,
      });
      setOgImage(uploaded.url);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Open Graph image upload failed. Please try again or paste an image URL.'
      );
    } finally {
      setUploadingOg(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      await saveSiteContent('settings', {
        docType: 'settings',
        brandName: settingsContent.brandName,
        studioName: settingsContent.studioName || 'Twinstamedia',
        logoUrl: settingsContent.logoUrl || DEFAULT_BRAND_LOGO_URL,
        seoTitle: seoTitle.trim().slice(0, 120),
        seoDescription: seoDescription.trim().slice(0, 300),
        seoKeywords: seoKeywords.trim().slice(0, 300),
        ogImage: sanitizeImageUrl(ogImage).slice(0, 2000),
        ogSiteName: ogSiteName.trim().slice(0, 120),
        twitterCard,
        projectsSeoTitle: projectsSeoTitle.trim().slice(0, 120),
        projectsSeoDescription: projectsSeoDescription.trim().slice(0, 300),
        servicesSeoTitle: servicesSeoTitle.trim().slice(0, 120),
        servicesSeoDescription: servicesSeoDescription.trim().slice(0, 300),
        aboutSeoTitle: aboutSeoTitle.trim().slice(0, 120),
        aboutSeoDescription: aboutSeoDescription.trim().slice(0, 300),
        contactSeoTitle: contactSeoTitle.trim().slice(0, 120),
        contactSeoDescription: contactSeoDescription.trim().slice(0, 300),
      });
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save SEO metadata.');
    } finally {
      setSaving(false);
    }
  };

  const previewUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://twinstamedia.studio';
  const resolvedOgPreview = resolvePreviewImageUrl(ogImage);

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
            SEO Manager
          </h2>
          <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
            Manage global meta titles, descriptions, Open Graph share images, and route-specific overrides dynamically in Firestore.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
        >
          {savedToast ? <Check className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
          <span>
            {saving ? 'Publishing...' : savedToast ? 'Published to <head>' : 'Publish SEO Tags'}
          </span>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-[#AA0000]/12 border border-[#AA0000]/40 text-xs text-[#170000] dark:text-[#F7F2F2]"
        >
          {errorMsg}
        </div>
      )}

      {/* Global Search Engine Meta */}
      <section className={`${cardClass} space-y-5`}>
        <div className="border-b border-[#690000]/10 dark:border-white/10 pb-4">
          <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
            Global Search &amp; Open Graph Defaults
          </p>
          <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-1">
            Injected live into &lt;title&gt;, meta[name=&quot;description&quot;], og:*, and twitter:* tags across the site.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
                Default Meta Title
              </label>
              <span className="font-mono-tabular text-[11px] text-[#7D6666] dark:text-[#8E7A7A]">
                {seoTitle.length} / 120 (ideal 50–65)
              </span>
            </div>
            <input
              type="text"
              maxLength={120}
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
                Open Graph Site Name
              </label>
              <input
                type="text"
                maxLength={120}
                value={ogSiteName}
                onChange={(e) => setOgSiteName(e.target.value)}
                placeholder="Twinstamedia — Temple Sylvester"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
                Twitter Card Format
              </label>
              <select
                value={twitterCard}
                onChange={(e) =>
                  setTwitterCard(e.target.value as 'summary_large_image' | 'summary')
                }
                className={inputClass}
              >
                <option value="summary_large_image">summary_large_image (1200x630 Banner)</option>
                <option value="summary">summary (Compact Card)</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
              Default Meta Description
            </label>
            <span className="font-mono-tabular text-[11px] text-[#7D6666] dark:text-[#8E7A7A]">
              {seoDescription.length} / 300 (ideal 120–160)
            </span>
          </div>
          <textarea
            rows={3}
            maxLength={300}
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
              Focus Keywords (comma-separated)
            </label>
            <span className="font-mono-tabular text-[11px] text-[#7D6666] dark:text-[#8E7A7A]">
              {seoKeywords.length} / 300
            </span>
          </div>
          <input
            type="text"
            maxLength={300}
            value={seoKeywords}
            onChange={(e) => setSeoKeywords(e.target.value)}
            placeholder="brand identity design, graphic design studio, editorial design, packaging design, Temple Sylvester, Twinstamedia"
            className={inputClass}
          />
        </div>

        {/* Open Graph Image Tag Manager */}
        <div className="pt-4 border-t border-[#690000]/10 dark:border-white/10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <label className="block text-xs font-medium text-[#170000] dark:text-[#F7F2F2]">
                Open Graph Share Image (og:image &amp; twitter:image)
              </label>
              <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-0.5">
                Recommended 1200 &times; 630px (1.91:1). Project case studies automatically prioritize their own cover image.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingOg ? `Uploading ${uploadProgress}%` : 'Upload OG Banner'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif"
                  disabled={uploadingOg}
                  onChange={handleOgUpload}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000] text-xs font-semibold text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Media Library</span>
              </button>

              <button
                type="button"
                onClick={() => setOgImage(DEFAULT_OG_IMAGE_URL)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 text-xs text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-[#F7F2F2] rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <input
            type="text"
            maxLength={2000}
            value={ogImage}
            onChange={(e) => setOgImage(e.target.value)}
            placeholder="https://... or /assets/aistudio/..."
            className={`${inputClass} font-mono-tabular`}
          />
        </div>
      </section>

      {/* Live Search & Social Card Previews */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`${cardClass} space-y-4`}>
          <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
            Google Search Result Preview
          </p>
          <div className="p-4 rounded-xl bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/10 space-y-1.5">
            <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] truncate">{previewUrl}</p>
            <p className="text-base font-medium text-[#1a0dab] dark:text-[#93c5fd] leading-snug line-clamp-2">
              {seoTitle || 'Untitled Portfolio'}
            </p>
            <p className="text-xs text-[#3A2525] dark:text-[#D9CACA] leading-relaxed line-clamp-3">
              {seoDescription || 'Add a meta description to control search result snippets.'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/10 space-y-1 text-[11px] font-mono-tabular text-[#5E4A4A] dark:text-[#B8A6A6]">
            <p className="text-[#170000] dark:text-[#F7F2F2] mb-1">
              Active &lt;head&gt; Tags Written Dynamically:
            </p>
            <p className="truncate">
              &lt;meta property=&quot;og:site_name&quot; content=&quot;{ogSiteName}&quot; /&gt;
            </p>
            <p className="truncate">
              &lt;meta property=&quot;og:image&quot; content=&quot;{resolvedOgPreview}&quot; /&gt;
            </p>
            <p className="truncate">
              &lt;meta name=&quot;twitter:card&quot; content=&quot;{twitterCard}&quot; /&gt;
            </p>
          </div>
        </div>

        <div className={`${cardClass} space-y-4`}>
          <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
            Open Graph Social Share Preview
          </p>
          <div className="rounded-xl overflow-hidden bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/12">
            <div className="aspect-[1.91/1] bg-[#690000]/10 dark:bg-[#0D0000] overflow-hidden">
              {resolvedOgPreview && !ogPreviewError ? (
                <img
                  src={resolvedOgPreview}
                  alt="Open Graph share preview"
                  referrerPolicy="no-referrer"
                  onError={() => setOgPreviewError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-[#7D6666] dark:text-[#8E7A7A]">
                  {resolvedOgPreview ? 'Preview image failed to load' : 'No og:image configured'}
                </div>
              )}
            </div>
            <div className="p-4 space-y-1 border-t border-[#690000]/10 dark:border-white/10">
              <p className="text-[11px] uppercase tracking-wider text-[#5E4A4A] dark:text-[#B8A6A6] font-mono-tabular truncate">
                {ogSiteName || previewUrl}
              </p>
              <p className="text-sm font-semibold text-[#170000] dark:text-[#F7F2F2] line-clamp-1">
                {seoTitle}
              </p>
              <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] line-clamp-2">
                {seoDescription}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Per-Route SEO Overrides */}
      <section className={`${cardClass} space-y-5`}>
        <div className="border-b border-[#690000]/10 dark:border-white/10 pb-4">
          <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
            Page-Specific Title &amp; Description Overrides
          </p>
          <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-1">
            Leave blank to inherit automatic page titles paired with your global defaults.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            {
              label: 'Selected Projects (/projects)',
              title: projectsSeoTitle,
              setTitle: setProjectsSeoTitle,
              desc: projectsSeoDescription,
              setDesc: setProjectsSeoDescription,
              placeholderTitle: 'Selected Projects — Temple Sylvester · Twinstamedia',
            },
            {
              label: 'Services (/services)',
              title: servicesSeoTitle,
              setTitle: setServicesSeoTitle,
              desc: servicesSeoDescription,
              setDesc: setServicesSeoDescription,
              placeholderTitle: 'Services — Temple Sylvester · Twinstamedia',
            },
            {
              label: 'About Me (/about)',
              title: aboutSeoTitle,
              setTitle: setAboutSeoTitle,
              desc: aboutSeoDescription,
              setDesc: setAboutSeoDescription,
              placeholderTitle: 'About Temple Sylvester — Twinstamedia',
            },
            {
              label: 'Contact (/contact)',
              title: contactSeoTitle,
              setTitle: setContactSeoTitle,
              desc: contactSeoDescription,
              setDesc: setContactSeoDescription,
              placeholderTitle: 'Contact & Commissions — Temple Sylvester',
            },
          ].map((route) => (
            <div
              key={route.label}
              className="p-4 rounded-xl bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/10 space-y-3"
            >
              <p className="text-xs font-semibold text-[#170000] dark:text-[#F7F2F2] font-mono-tabular">
                {route.label}
              </p>
              <div>
                <label className="block text-[11px] text-[#5E4A4A] dark:text-[#B8A6A6] mb-1">
                  Meta Title Override
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={route.title}
                  onChange={(e) => route.setTitle(e.target.value)}
                  placeholder={route.placeholderTitle}
                  className="w-full px-3 py-2 bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/12 rounded-lg text-xs text-[#170000] dark:text-[#F7F2F2]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5E4A4A] dark:text-[#B8A6A6] mb-1">
                  Meta Description Override
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={route.desc}
                  onChange={(e) => route.setDesc(e.target.value)}
                  placeholder="Optional custom meta description for this route..."
                  className="w-full px-3 py-2 bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/12 rounded-lg text-xs text-[#170000] dark:text-[#F7F2F2]"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Built-in Technical SEO Status */}
      <section className={`${cardClass} space-y-4`}>
        <div className="border-b border-[#690000]/10 dark:border-white/10 pb-4">
          <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
            Technical SEO Status
          </p>
          <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-1">
            Automatic crawl directives, canonical URLs, and Schema.org structured data are active across all routes.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono-tabular text-[#5E4A4A] dark:text-[#B8A6A6]">
          <div className="p-3 rounded-xl bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/10">
            <span className="text-[#AA0000] dark:text-[#E84848] block mb-0.5">Structured Data</span>
            Schema.org JSON-LD (@graph) Active
          </div>
          <div className="p-3 rounded-xl bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/10">
            <span className="text-[#AA0000] dark:text-[#E84848] block mb-0.5">Crawl Files</span>
            /robots.txt &amp; /sitemap.xml Live
          </div>
          <div className="p-3 rounded-xl bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/10">
            <span className="text-[#AA0000] dark:text-[#E84848] block mb-0.5">Admin Indexing</span>
            /admin Protected (noindex, nofollow)
          </div>
        </div>
      </section>

      <MediaPickerModal
        isOpen={pickerOpen}
        defaultFolder="SEO"
        onSelect={(url) => setOgImage(url)}
        onClose={() => setPickerOpen(false)}
      />
    </form>
  );
};
