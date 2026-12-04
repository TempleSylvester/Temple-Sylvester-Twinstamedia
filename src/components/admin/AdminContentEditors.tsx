import React, { useEffect, useState } from 'react';
import { Check, Image as ImageIcon, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import {
  ADMIN_EMAIL,
  FIREBASE_PROJECT_ID,
  FIRESTORE_DATABASE_ID,
} from '../../firebase';
import { DEFAULT_ABOUT_PHOTO_URL, DEFAULT_BRAND_LOGO_URL } from '../../lib/seedDefaults';
import {
  CLOUDINARY_CLOUD_NAME,
  isCloudinaryConfigured,
  uploadImageToStorage,
} from '../../lib/storageUpload';
import { sanitizeHref, sanitizeImageUrl } from '../../lib/urlSafety';
import { SocialLinkItem } from '../../types/portfolio';
import { BrandMark } from '../BrandMark';
import { MediaPickerModal } from './MediaPickerModal';

const inputClass =
  'w-full px-3.5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]';
const cardClass =
  'bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl p-6 shadow-sm';
const labelClass = 'block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5';

export const AdminAboutEditor: React.FC = () => {
  const { aboutContent, saveSiteContent, saveMediaRecord, user } = usePortfolio();

  const [fullName, setFullName] = useState(aboutContent.fullName);
  const [roleTitle, setRoleTitle] = useState(aboutContent.roleTitle);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(aboutContent.profilePhotoUrl);
  const [aboutIntro, setAboutIntro] = useState(aboutContent.aboutIntro);
  const [biography, setBiography] = useState(aboutContent.biography);
  const [philosophy, setPhilosophy] = useState(aboutContent.philosophy);
  const [experienceText, setExperienceText] = useState(aboutContent.experience.join('\n'));
  const [skillsText, setSkillsText] = useState(aboutContent.skills.join('\n'));
  const [toolsText, setToolsText] = useState(aboutContent.tools.join('\n'));
  const [location, setLocation] = useState(aboutContent.location);
  const [availability, setAvailability] = useState(aboutContent.availability);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoProgress, setPhotoProgress] = useState(0);
  const [photoError, setPhotoError] = useState<string | null>(null);

  useEffect(() => {
    setFullName(aboutContent.fullName);
    setRoleTitle(aboutContent.roleTitle);
    setProfilePhotoUrl(aboutContent.profilePhotoUrl);
    setAboutIntro(aboutContent.aboutIntro);
    setBiography(aboutContent.biography);
    setPhilosophy(aboutContent.philosophy);
    setExperienceText(aboutContent.experience.join('\n'));
    setSkillsText(aboutContent.skills.join('\n'));
    setToolsText(aboutContent.tools.join('\n'));
    setLocation(aboutContent.location);
    setAvailability(aboutContent.availability);
  }, [aboutContent]);

  const handleManualPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) {
      setPhotoError('Please sign in with an authorized studio account to upload images.');
      e.target.value = '';
      return;
    }
    setPhotoError(null);
    setUploadingPhoto(true);
    setPhotoProgress(0);
    try {
      const uploaded = await uploadImageToStorage(file, 'Profile', setPhotoProgress);
      const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveMediaRecord({
        id,
        name: uploaded.name,
        url: uploaded.url,
        storagePath: uploaded.storagePath,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        alt: `${fullName || 'Temple Sylvester'} portrait`,
        folder: 'Profile',
        uploadedBy: user.uid,
      });
      setProfilePhotoUrl(uploaded.url);
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Portrait upload failed. Please try again or paste an image URL below.'
      );
    } finally {
      setUploadingPhoto(false);
      setPhotoProgress(0);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaving(true);
    try {
      await saveSiteContent('about', {
        docType: 'about',
        fullName: fullName.trim().slice(0, 120),
        roleTitle: roleTitle.trim().slice(0, 140),
        profilePhotoUrl: (profilePhotoUrl.trim() || DEFAULT_ABOUT_PHOTO_URL).slice(0, 2000),
        aboutIntro: aboutIntro.trim().slice(0, 600),
        biography: biography.trim().slice(0, 4000),
        philosophy: philosophy.trim().slice(0, 2000),
        experience: experienceText
          .split('\n')
          .map((s) => s.trim().slice(0, 240))
          .filter(Boolean)
          .slice(0, 12),
        skills: skillsText
          .split('\n')
          .map((s) => s.trim().slice(0, 80))
          .filter(Boolean)
          .slice(0, 24),
        tools: toolsText
          .split('\n')
          .map((s) => s.trim().slice(0, 80))
          .filter(Boolean)
          .slice(0, 24),
        location: location.trim().slice(0, 120),
        availability: availability.trim().slice(0, 160),
      });
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2500);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save About Me changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
            About Me
          </h2>
          <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
            Update your biography, portrait photo, experience timeline, skills, and availability.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
        >
          {savedToast ? <Check className="w-4 h-4" /> : null}
          <span>{saving ? 'Saving...' : savedToast ? 'Saved' : 'Save About Me'}</span>
        </button>
      </div>

      {saveError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-[#AA0000]/12 border border-[#AA0000]/40 text-xs text-[#170000] dark:text-[#F7F2F2]"
        >
          {saveError}
        </div>
      )}

      {/* Portrait Photo Direct Editor */}
      <div className={`${cardClass} space-y-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-5 border-b border-[#690000]/10 dark:border-white/10">
          <div className="w-24 aspect-[4/5] rounded-xl overflow-hidden bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 shrink-0">
            {sanitizeImageUrl(profilePhotoUrl) ? (
              <img
                src={sanitizeImageUrl(profilePhotoUrl)}
                alt={fullName || 'Profile portrait'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            ) : null}
          </div>

          <div className="flex-1 space-y-3">
            <div>
              <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
                About Me Portrait Photo
              </p>
              <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-0.5">
                Upload a new photo directly, select from Media Library, or paste any image URL, then click &ldquo;Save About Me&rdquo;.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingPhoto ? `Uploading ${photoProgress}%` : 'Upload New Photo'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif"
                  disabled={uploadingPhoto}
                  onChange={handleManualPhotoUpload}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#FAF6F6] dark:bg-[#100000] hover:bg-[#690000]/10 border border-[#690000]/20 dark:border-white/15 text-xs font-semibold text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Media Library</span>
              </button>

              <button
                type="button"
                onClick={() => setProfilePhotoUrl(DEFAULT_ABOUT_PHOTO_URL)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FAF6F6] dark:bg-[#100000] hover:bg-[#690000]/10 border border-[#690000]/20 dark:border-white/15 text-xs text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-[#F7F2F2] rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </button>
            </div>
          </div>
        </div>

        {photoError && (
          <div className="p-3.5 rounded-lg bg-[#AA0000]/12 border border-[#AA0000]/40 text-xs text-[#170000] dark:text-[#F7F2F2]">
            {photoError}
          </div>
        )}

        <div>
          <label className={labelClass}>Portrait Image URL or Path</label>
          <input
            type="text"
            maxLength={2000}
            value={profilePhotoUrl}
            onChange={(e) => setProfilePhotoUrl(e.target.value)}
            placeholder="/assets/aistudio/TEMPLE_TWINSTA_3c62a353.jpg"
            className={`${inputClass} font-mono-tabular`}
          />
        </div>
      </div>

      <div className={`${cardClass} space-y-5`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Full Name</label>
            <input
              type="text"
              maxLength={120}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Professional Title</label>
            <input
              type="text"
              maxLength={140}
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Location</label>
            <input
              type="text"
              maxLength={120}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Availability Status</label>
            <input
              type="text"
              maxLength={160}
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Professional Introduction</label>
          <textarea
            rows={2}
            maxLength={600}
            value={aboutIntro}
            onChange={(e) => setAboutIntro(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Biography</label>
          <textarea
            rows={5}
            maxLength={4000}
            value={biography}
            onChange={(e) => setBiography(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Design Philosophy</label>
          <textarea
            rows={3}
            maxLength={2000}
            value={philosophy}
            onChange={(e) => setPhilosophy(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>Experience (1 per line)</label>
            <textarea
              rows={5}
              value={experienceText}
              onChange={(e) => setExperienceText(e.target.value)}
              className={`${inputClass} text-xs`}
            />
          </div>
          <div>
            <label className={labelClass}>Core Skills (1 per line)</label>
            <textarea
              rows={5}
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className={`${inputClass} text-xs`}
            />
          </div>
          <div>
            <label className={labelClass}>Software &amp; Tools (1 per line)</label>
            <textarea
              rows={5}
              value={toolsText}
              onChange={(e) => setToolsText(e.target.value)}
              className={`${inputClass} text-xs`}
            />
          </div>
        </div>
      </div>

      <MediaPickerModal
        isOpen={pickerOpen}
        defaultFolder="Profile"
        onSelect={(url) => setProfilePhotoUrl(url)}
        onClose={() => setPickerOpen(false)}
      />
    </form>
  );
};

export const AdminContactEditor: React.FC = () => {
  const { contactContent, saveSiteContent, enquiries, updateEnquiryStatus, deleteEnquiry } =
    usePortfolio();

  const [email, setEmail] = useState(contactContent.email);
  const [whatsapp, setWhatsapp] = useState(contactContent.whatsapp);
  const [linkedin, setLinkedin] = useState(contactContent.linkedin);
  const [behance, setBehance] = useState(contactContent.behance);
  const [instagram, setInstagram] = useState(contactContent.instagram);
  const [otherLinks, setOtherLinks] = useState<SocialLinkItem[]>(contactContent.otherLinks ?? []);
  const [newLabel, setNewLabel] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  useEffect(() => {
    setEmail(contactContent.email);
    setWhatsapp(contactContent.whatsapp);
    setLinkedin(contactContent.linkedin);
    setBehance(contactContent.behance);
    setInstagram(contactContent.instagram);
    setOtherLinks(contactContent.otherLinks ?? []);
  }, [contactContent]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setSaving(true);
    try {
      await saveSiteContent('contact', {
        docType: 'contact',
        email: email.trim().slice(0, 160),
        whatsapp: whatsapp.trim().slice(0, 120),
        linkedin: linkedin.trim().slice(0, 300),
        behance: behance.trim().slice(0, 300),
        instagram: instagram.trim().slice(0, 300),
        otherLinks: otherLinks.slice(0, 8),
      });
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2500);
    } catch (err) {
      setContactError(err instanceof Error ? err.message : 'Unable to save contact information.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
              Contact Information
            </h2>
            <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
              Manage public contact details and review incoming client enquiries.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {savedToast ? <Check className="w-4 h-4" /> : null}
            <span>{saving ? 'Saving...' : savedToast ? 'Saved' : 'Save Contact Details'}</span>
          </button>
        </div>

        {contactError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-[#AA0000]/12 border border-[#AA0000]/40 text-xs text-[#170000] dark:text-[#F7F2F2]"
          >
            {contactError}
          </div>
        )}

        <div className={`${cardClass} space-y-4`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Public Email</label>
              <input
                type="email"
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="studio@yourdomain.com"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>WhatsApp Number</label>
              <input
                type="text"
                maxLength={120}
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+44 7700 900000"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>LinkedIn URL</label>
              <input
                type="url"
                maxLength={300}
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Behance URL</label>
              <input
                type="url"
                maxLength={300}
                value={behance}
                onChange={(e) => setBehance(e.target.value)}
                placeholder="https://behance.net/..."
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Instagram URL</label>
              <input
                type="url"
                maxLength={300}
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="https://instagram.com/..."
                className={inputClass}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#690000]/10 dark:border-white/10 space-y-3">
            <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">Additional Social Links</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                maxLength={60}
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Platform (e.g. Dribbble)"
                className="sm:w-48 px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-xs text-[#170000] dark:text-[#F7F2F2]"
              />
              <input
                type="url"
                maxLength={300}
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://..."
                className="flex-1 px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-xs text-[#170000] dark:text-[#F7F2F2]"
              />
              <button
                type="button"
                disabled={!newLabel.trim() || !sanitizeHref(newUrl) || otherLinks.length >= 8}
                onClick={() => {
                  const safe = sanitizeHref(newUrl);
                  if (!safe) return;
                  setOtherLinks([...otherLinks, { label: newLabel.trim(), url: safe }]);
                  setNewLabel('');
                  setNewUrl('');
                }}
                className="inline-flex items-center justify-center gap-1 px-4 py-2 bg-[#FAF6F6] dark:bg-[#100000] hover:bg-[#690000]/10 border border-[#690000]/20 dark:border-white/15 disabled:opacity-40 text-xs text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Link</span>
              </button>
            </div>
            {otherLinks.length > 0 && (
              <div className="space-y-2">
                {otherLinks.map((lk, i) => (
                  <div
                    key={`${lk.label}-${i}`}
                    className="flex items-center justify-between px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/10 rounded-lg text-xs"
                  >
                    <span>
                      <strong className="text-[#170000] dark:text-[#F7F2F2]">{lk.label}:</strong>{' '}
                      <span className="text-[#5E4A4A] dark:text-[#B8A6A6]">{lk.url}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setOtherLinks(otherLinks.filter((_, idx) => idx !== i))}
                      className="text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#AA0000] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </form>

      {/* Incoming Client Enquiries */}
      <section className={`${cardClass} space-y-5`}>
        <div>
          <h3 className="font-display text-lg font-semibold text-[#170000] dark:text-[#F7F2F2]">
            Incoming Project Enquiries ({enquiries.length})
          </h3>
          <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-0.5">
            Project briefs submitted via the public Contact / Start a Project form appear here in Studio Admin.
          </p>
        </div>

        {enquiries.length === 0 ? (
          <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">No enquiries submitted yet.</p>
        ) : (
          <div className="divide-y divide-[#690000]/10 dark:divide-white/10">
            {enquiries.map((enq) => (
              <div key={enq.id} className="py-4 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-[#170000] dark:text-[#F7F2F2]">
                      {enq.name} &middot;{' '}
                      <a
                        href={`mailto:${enq.email}`}
                        className="text-[#AA0000] dark:text-[#E84848] hover:underline"
                      >
                        {enq.email}
                      </a>
                    </p>
                    <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
                      {enq.projectType} &middot; {enq.budgetRange}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`mailto:${encodeURIComponent(enq.email)}?subject=${encodeURIComponent(
                        `Re: ${enq.projectType} Enquiry`
                      )}`}
                      className="px-2.5 py-1 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000] rounded text-xs text-[#170000] dark:text-[#F7F2F2] transition-colors"
                    >
                      Reply
                    </a>
                    <select
                      value={enq.status}
                      onChange={async (e) => {
                        setContactError(null);
                        try {
                          await updateEnquiryStatus(
                            enq.id,
                            e.target.value as 'new' | 'reviewed' | 'archived'
                          );
                        } catch (err) {
                          setContactError(
                            err instanceof Error ? err.message : 'Unable to update enquiry status.'
                          );
                        }
                      }}
                      className="px-2.5 py-1 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded text-xs text-[#170000] dark:text-[#F7F2F2]"
                    >
                      <option value="new">New</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="archived">Archived</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        setContactError(null);
                        try {
                          await deleteEnquiry(enq.id);
                        } catch (err) {
                          setContactError(
                            err instanceof Error ? err.message : 'Unable to delete enquiry.'
                          );
                        }
                      }}
                      aria-label={`Delete enquiry from ${enq.name}`}
                      className="p-1.5 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#AA0000] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-[#3A2525] dark:text-[#D9CACA] whitespace-pre-line">
                  {enq.description}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export const AdminWebsiteContentEditor: React.FC = () => {
  const { homeContent, saveSiteContent } = usePortfolio();

  const [headline, setHeadline] = useState(homeContent.headline);
  const [introduction, setIntroduction] = useState(homeContent.introduction);
  const [navSelectedDesc, setNavSelectedDesc] = useState(homeContent.navSelectedDesc);
  const [navServicesDesc, setNavServicesDesc] = useState(homeContent.navServicesDesc);
  const [navAboutDesc, setNavAboutDesc] = useState(homeContent.navAboutDesc);
  const [navContactDesc, setNavContactDesc] = useState(homeContent.navContactDesc);
  const [footerText, setFooterText] = useState(homeContent.footerText);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  useEffect(() => {
    setHeadline(homeContent.headline);
    setIntroduction(homeContent.introduction);
    setNavSelectedDesc(homeContent.navSelectedDesc);
    setNavServicesDesc(homeContent.navServicesDesc);
    setNavAboutDesc(homeContent.navAboutDesc);
    setNavContactDesc(homeContent.navContactDesc);
    setFooterText(homeContent.footerText);
  }, [homeContent]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setCopyError(null);
    setSaving(true);
    try {
      await saveSiteContent('home', {
        docType: 'home',
        brandName: homeContent.brandName,
        studioName: homeContent.studioName || 'Twinstamedia',
        logoUrl: homeContent.logoUrl || DEFAULT_BRAND_LOGO_URL,
        headline: headline.trim().slice(0, 240),
        introduction: introduction.trim().slice(0, 1200),
        navSelectedDesc: navSelectedDesc.trim().slice(0, 160),
        navServicesDesc: navServicesDesc.trim().slice(0, 160),
        navAboutDesc: navAboutDesc.trim().slice(0, 160),
        navContactDesc: navContactDesc.trim().slice(0, 160),
        footerText: footerText.trim().slice(0, 300),
      });
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2500);
    } catch (err) {
      setCopyError(err instanceof Error ? err.message : 'Unable to save website content.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
            Website Content
          </h2>
          <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
            Edit homepage headline, studio introduction, navigation captions, and footer text.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
        >
          {savedToast ? <Check className="w-4 h-4" /> : null}
          <span>{saving ? 'Saving...' : savedToast ? 'Saved' : 'Save Copy'}</span>
        </button>
      </div>

      {copyError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-[#AA0000]/12 border border-[#AA0000]/40 text-xs text-[#170000] dark:text-[#F7F2F2]"
        >
          {copyError}
        </div>
      )}

      <div className={`${cardClass} space-y-5`}>
        <div>
          <label className={labelClass}>Homepage Headline</label>
          <input
            type="text"
            maxLength={240}
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Homepage Introduction</label>
          <textarea
            rows={3}
            maxLength={1200}
            value={introduction}
            onChange={(e) => setIntroduction(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className={labelClass}>01 — Selected Projects Caption</label>
            <input
              type="text"
              maxLength={160}
              value={navSelectedDesc}
              onChange={(e) => setNavSelectedDesc(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>02 — Services Caption</label>
            <input
              type="text"
              maxLength={160}
              value={navServicesDesc}
              onChange={(e) => setNavServicesDesc(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>03 — About Me Caption</label>
            <input
              type="text"
              maxLength={160}
              value={navAboutDesc}
              onChange={(e) => setNavAboutDesc(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>04 — Contact Caption</label>
            <input
              type="text"
              maxLength={160}
              value={navContactDesc}
              onChange={(e) => setNavContactDesc(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Footer Copy</label>
          <input
            type="text"
            maxLength={300}
            value={footerText}
            onChange={(e) => setFooterText(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>
    </form>
  );
};

export const AdminSettingsEditor: React.FC = () => {
  const { settingsContent, saveSiteContent, saveMediaRecord, user } = usePortfolio();

  const [brandName, setBrandName] = useState(settingsContent.brandName);
  const [studioName, setStudioName] = useState(settingsContent.studioName || 'Twinstamedia');
  const [logoUrl, setLogoUrl] = useState(settingsContent.logoUrl || DEFAULT_BRAND_LOGO_URL);
  const [seoTitle, setSeoTitle] = useState(settingsContent.seoTitle);
  const [seoDescription, setSeoDescription] = useState(settingsContent.seoDescription);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [logoPickerOpen, setLogoPickerOpen] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoProgress, setLogoProgress] = useState(0);
  const [logoError, setLogoError] = useState<string | null>(null);

  useEffect(() => {
    setBrandName(settingsContent.brandName);
    setStudioName(settingsContent.studioName || 'Twinstamedia');
    setLogoUrl(settingsContent.logoUrl || DEFAULT_BRAND_LOGO_URL);
    setSeoTitle(settingsContent.seoTitle);
    setSeoDescription(settingsContent.seoDescription);
  }, [settingsContent]);

  const handleManualLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) {
      setLogoError('Please sign in with an authorized studio account to upload images.');
      e.target.value = '';
      return;
    }
    setLogoError(null);
    setUploadingLogo(true);
    setLogoProgress(0);
    try {
      const uploaded = await uploadImageToStorage(file, 'Brand', setLogoProgress);
      const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveMediaRecord({
        id,
        name: uploaded.name,
        url: uploaded.url,
        storagePath: uploaded.storagePath,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        alt: `${studioName || brandName} brand logo`,
        folder: 'Brand',
        uploadedBy: user.uid,
      });
      setLogoUrl(uploaded.url);
    } catch (err) {
      setLogoError(
        err instanceof Error
          ? err.message
          : 'Logo upload failed. Please try again or paste an image URL below.'
      );
    } finally {
      setUploadingLogo(false);
      setLogoProgress(0);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError(null);
    setSaving(true);
    try {
      await saveSiteContent('settings', {
        docType: 'settings',
        brandName: brandName.trim().slice(0, 80),
        studioName: studioName.trim().slice(0, 80),
        logoUrl: logoUrl.trim().slice(0, 2000),
        seoTitle: seoTitle.trim().slice(0, 120),
        seoDescription: seoDescription.trim().slice(0, 300),
        seoKeywords: settingsContent.seoKeywords ?? '',
        ogImage: settingsContent.ogImage,
        ogSiteName: settingsContent.ogSiteName,
        twitterCard: settingsContent.twitterCard,
        projectsSeoTitle: settingsContent.projectsSeoTitle ?? '',
        projectsSeoDescription: settingsContent.projectsSeoDescription ?? '',
        servicesSeoTitle: settingsContent.servicesSeoTitle ?? '',
        servicesSeoDescription: settingsContent.servicesSeoDescription ?? '',
        aboutSeoTitle: settingsContent.aboutSeoTitle ?? '',
        aboutSeoDescription: settingsContent.aboutSeoDescription ?? '',
        contactSeoTitle: settingsContent.contactSeoTitle ?? '',
        contactSeoDescription: settingsContent.contactSeoDescription ?? '',
      });
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2500);
    } catch (err) {
      setSettingsError(err instanceof Error ? err.message : 'Unable to save studio settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
              Brand Logo, Identity &amp; SEO
            </h2>
            <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
              Update your brand logo manually, customize your display name and sub-brand, and manage SEO metadata.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {savedToast ? <Check className="w-4 h-4" /> : null}
            <span>{saving ? 'Saving...' : savedToast ? 'Saved' : 'Save Settings'}</span>
          </button>
        </div>

        {settingsError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-[#AA0000]/12 border border-[#AA0000]/40 text-xs text-[#170000] dark:text-[#F7F2F2]"
          >
            {settingsError}
          </div>
        )}

        {/* Brand Logo & Lockup Card */}
        <section className={`${cardClass} space-y-5`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#690000]/10 dark:border-white/10">
            <div>
              <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848] mb-2">
                Live Header &amp; Footer Lockup Preview
              </p>
              <div className="p-4 rounded-xl bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/12 inline-flex">
                <BrandMark
                  size="lg"
                  overrideBrandName={brandName}
                  overrideStudioName={studioName}
                  overrideLogoUrl={logoUrl}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{uploadingLogo ? `Uploading ${logoProgress}%` : 'Upload New Logo'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif"
                  disabled={uploadingLogo}
                  onChange={handleManualLogoUpload}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={() => setLogoPickerOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] hover:bg-[#690000]/10 border border-[#690000]/20 dark:border-white/15 text-xs font-semibold text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" />
                <span>Media Library</span>
              </button>

              <button
                type="button"
                onClick={() => setLogoUrl(DEFAULT_BRAND_LOGO_URL)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] hover:bg-[#690000]/10 border border-[#690000]/20 dark:border-white/15 text-xs text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-[#F7F2F2] rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </button>
            </div>
          </div>

          {logoError && (
            <div className="p-3.5 rounded-lg bg-[#AA0000]/12 border border-[#AA0000]/40 text-xs text-[#170000] dark:text-[#F7F2F2]">
              {logoError}
            </div>
          )}

          <div>
            <label className={labelClass}>Brand Logo Image URL or Local Path</label>
            <input
              type="text"
              maxLength={2000}
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="/assets/aistudio/image_3191fa9f.png"
              className={`${inputClass} font-mono-tabular`}
            />
            <p className="text-[11px] text-[#7D6666] dark:text-[#8E7A7A] mt-1.5">
              Upload an image directly, choose from Media Library, or paste any image URL, then click &ldquo;Save Settings&rdquo; to publish across the website.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Primary Display Name</label>
              <input
                type="text"
                maxLength={80}
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="Temple Sylvester"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Studio Brand Name (Small Under Name)</label>
              <input
                type="text"
                maxLength={80}
                value={studioName}
                onChange={(e) => setStudioName(e.target.value)}
                placeholder="Twinstamedia"
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {/* SEO Configuration Card */}
        <div className={`${cardClass} space-y-4`}>
          <h3 className="font-display text-lg font-semibold text-[#170000] dark:text-[#F7F2F2]">
            Search Engine &amp; Social Metadata
          </h3>
          <div>
            <label className={labelClass}>Default SEO Page Title</label>
            <input
              type="text"
              maxLength={120}
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Default SEO Meta Description</label>
            <textarea
              rows={3}
              maxLength={300}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </form>

      {/* Connected Backend & Custom Domain Summary */}
      <section className={`${cardClass} space-y-4`}>
        <h3 className="font-display text-lg font-semibold text-[#170000] dark:text-[#F7F2F2]">
          Firebase Backend &amp; Deployment Reference
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/10 rounded-xl">
            <p className="text-[#5E4A4A] dark:text-[#B8A6A6]">Firebase Project ID</p>
            <p className="font-mono-tabular text-[#170000] dark:text-[#F7F2F2] mt-1">
              {FIREBASE_PROJECT_ID || 'Not configured'}
            </p>
          </div>
          <div className="p-3.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/10 rounded-xl">
            <p className="text-[#5E4A4A] dark:text-[#B8A6A6]">Firestore Database ID</p>
            <p className="font-mono-tabular text-[#170000] dark:text-[#F7F2F2] mt-1">
              {FIREBASE_PROJECT_ID ? FIRESTORE_DATABASE_ID : 'Not configured'}
            </p>
          </div>
          <div className="p-3.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/10 rounded-xl">
            <p className="text-[#5E4A4A] dark:text-[#B8A6A6]">Media Storage (Cloudinary)</p>
            <p className="font-mono-tabular text-[#170000] dark:text-[#F7F2F2] mt-1">
              {isCloudinaryConfigured ? CLOUDINARY_CLOUD_NAME : 'Not connected (URL paste active)'}
            </p>
          </div>
          <div className="p-3.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/10 rounded-xl">
            <p className="text-[#5E4A4A] dark:text-[#B8A6A6]">Primary Privileged Admin Email</p>
            <p className="font-mono-tabular text-[#170000] dark:text-[#F7F2F2] mt-1">
              {ADMIN_EMAIL}
            </p>
          </div>
        </div>
        <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] leading-relaxed">
          Image uploads in Studio Admin save directly to Cloudinary via{' '}
          <code className="text-[#170000] dark:text-[#F7F2F2]">VITE_CLOUDINARY_CLOUD_NAME</code> and an unsigned{' '}
          <code className="text-[#170000] dark:text-[#F7F2F2]">VITE_CLOUDINARY_UPLOAD_PRESET</code>, while projects, copy, and media links sync live without rebuilding or redeploying your site.
        </p>
      </section>

      <MediaPickerModal
        isOpen={logoPickerOpen}
        defaultFolder="Brand"
        onSelect={(url) => setLogoUrl(url)}
        onClose={() => setLogoPickerOpen(false)}
      />
    </div>
  );
};
