import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  Image as ImageIcon,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { sanitizeImageUrl } from '../../lib/urlSafety';
import { GalleryItem, PerformanceMetric, ProjectItem, ProjectStatus } from '../../types/portfolio';
import { MediaPickerModal } from './MediaPickerModal';

const cardClass =
  'bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl p-6 shadow-sm';
const inputClass =
  'w-full px-3.5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]';
const labelClass = 'block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5';

export const AdminProjects: React.FC = () => {
  const { projects, categories, saveProject, deleteProject } = usePortfolio();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [editing, setEditing] = useState<ProjectItem | null>(null);
  const [isNew, setIsNew] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [client, setClient] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [shortDescription, setShortDescription] = useState('');
  const [overview, setOverview] = useState('');
  const [objectives, setObjectives] = useState('');
  const [creativeDirection, setCreativeDirection] = useState('');
  const [designStrategy, setDesignStrategy] = useState('');
  const [logoNotes, setLogoNotes] = useState('');
  const [typographyNotes, setTypographyNotes] = useState('');
  const [brandApplications, setBrandApplications] = useState('');
  const [colorPalette, setColorPalette] = useState<string[]>([]);
  const [newColorInput, setNewColorInput] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetric[]>([]);
  const [status, setStatus] = useState<ProjectStatus>('draft');
  const [featured, setFeatured] = useState(false);
  const [sortOrder, setSortOrder] = useState(1);

  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = useState<'cover' | 'gallery' | null>(null);
  const [previewProject, setPreviewProject] = useState<ProjectItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearGallery, setConfirmClearGallery] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        (p.client ?? '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [projects, search, statusFilter]);

  const openNew = () => {
    const firstCat = categories[0];
    const nextOrder = projects.length + 1;
    const draftId = `proj-${Date.now()}`;
    setActionError(null);
    setIsNew(true);
    setEditing({
      id: draftId,
      title: '',
      slug: '',
      categoryId: firstCat?.id ?? 'brand-identity',
      categoryName: firstCat?.name ?? 'Brand Identity',
      year: String(new Date().getFullYear()),
      shortDescription: '',
      status: 'draft',
      featured: false,
      sortOrder: nextOrder,
    });
    setTitle('');
    setSlug('');
    setClient('');
    setCategoryId(firstCat?.id ?? 'brand-identity');
    setYear(String(new Date().getFullYear()));
    setShortDescription('');
    setOverview('');
    setObjectives('');
    setCreativeDirection('');
    setDesignStrategy('');
    setLogoNotes('');
    setTypographyNotes('');
    setBrandApplications('');
    setColorPalette([]);
    setCoverImageUrl('');
    setGalleryItems([]);
    setPerformanceMetrics([
      { label: 'Engagement', score: 88, unit: '%' },
      { label: 'Impact', score: 84, unit: '%' },
      { label: 'Brand Recall', score: 91, unit: '%' },
    ]);
    setStatus('draft');
    setFeatured(false);
    setSortOrder(nextOrder);
  };

  const openEdit = (p: ProjectItem) => {
    const fallbackCat = categories[0];
    setActionError(null);
    setIsNew(false);
    setEditing(p);
    setTitle(p.title);
    setSlug(p.slug);
    setClient(p.client ?? '');
    setCategoryId(p.categoryId || fallbackCat?.id || 'brand-identity');
    setYear(p.year);
    setShortDescription(p.shortDescription);
    setOverview(p.overview ?? '');
    setObjectives(p.objectives ?? '');
    setCreativeDirection(p.creativeDirection ?? '');
    setDesignStrategy(p.designStrategy ?? '');
    setLogoNotes(p.logoNotes ?? '');
    setTypographyNotes(p.typographyNotes ?? '');
    setBrandApplications(p.brandApplications ?? '');
    setColorPalette(p.colorPalette ?? []);
    setCoverImageUrl(p.coverImageUrl ?? '');
    setGalleryItems(p.galleryItems ?? []);
    setPerformanceMetrics(p.performanceMetrics ?? []);
    setStatus(p.status);
    setFeatured(p.featured);
    setSortOrder(p.sortOrder);
  };

  const buildPayload = (
    overrideStatus?: ProjectStatus
  ): Omit<ProjectItem, 'createdAt' | 'updatedAt'> => {
    const fallbackCat = categories[0];
    const selectedCat = categories.find((c) => c.id === categoryId) ?? fallbackCat;
    const resolvedSlug =
      (slug || title)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || `project-${Date.now()}`;

    return {
      id: editing!.id,
      title: title.trim(),
      slug: resolvedSlug,
      client: client.trim(),
      categoryId: selectedCat?.id || categoryId || 'brand-identity',
      categoryName: selectedCat?.name || 'Brand Identity',
      year: year.trim() || String(new Date().getFullYear()),
      shortDescription: shortDescription.trim(),
      overview: overview.trim(),
      objectives: objectives.trim(),
      creativeDirection: creativeDirection.trim(),
      designStrategy: designStrategy.trim(),
      logoNotes: logoNotes.trim(),
      typographyNotes: typographyNotes.trim(),
      brandApplications: brandApplications.trim(),
      colorPalette,
      coverImageUrl: coverImageUrl.trim(),
      galleryItems,
      performanceMetrics,
      status: overrideStatus ?? status,
      featured,
      sortOrder,
    };
  };

  const handleSave = async (e: React.FormEvent, overrideStatus?: ProjectStatus) => {
    e.preventDefault();
    if (!editing) return;
    if (!title.trim()) {
      setActionError('Please enter a Project Title before saving.');
      return;
    }
    if (!shortDescription.trim()) {
      setActionError('Please enter a Short Gallery Description before saving.');
      return;
    }
    setActionError(null);
    setSaving(true);
    try {
      await saveProject(buildPayload(overrideStatus), isNew);
      setEditing(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to save project.');
    } finally {
      setSaving(false);
    }
  };

  const quickToggleStatus = async (p: ProjectItem) => {
    setActionError(null);
    const nextStatus: ProjectStatus = p.status === 'published' ? 'draft' : 'published';
    try {
      await saveProject({ ...p, status: nextStatus }, false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update project status.');
    }
  };

  const quickToggleFeatured = async (p: ProjectItem) => {
    setActionError(null);
    try {
      await saveProject({ ...p, featured: !p.featured }, false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update featured status.');
    }
  };

  const moveOrder = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= filtered.length) return;
    setActionError(null);
    const current = filtered[idx];
    const swap = filtered[targetIdx];
    try {
      await Promise.all([
        saveProject({ ...current, sortOrder: swap.sortOrder }, false),
        saveProject({ ...swap, sortOrder: current.sortOrder }, false),
      ]);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to reorder projects.');
    }
  };

  const moveGalleryItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= galleryItems.length) return;
    const copy = [...galleryItems];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    setGalleryItems(copy);
  };

  if (editing) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#690000]/15 dark:border-white/10">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
              {isNew ? 'Create Project' : `Edit: ${editing.title}`}
            </h2>
            <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
              Populate only the sections relevant to this case study. Blank sections are automatically omitted on the public page.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewProject(buildPayload())}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000] text-xs font-medium text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActionError(null);
                setEditing(null);
              }}
              className="px-3.5 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 text-xs text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white rounded-lg cursor-pointer"
            >
              Back to List
            </button>
          </div>
        </div>

        {actionError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-[#AA0000]/12 border border-[#AA0000]/40 text-xs text-[#170000] dark:text-[#F7F2F2]"
          >
            {actionError}
          </div>
        )}

        <form onSubmit={(e) => handleSave(e)} className="space-y-8">
          {/* Core Details */}
          <section className={`${cardClass} space-y-5`}>
            <h3 className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
              Core Project Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Project Title *</label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (isNew) {
                      setSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/(^-|-$)/g, '')
                      );
                    }
                  }}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>URL Slug *</label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className={`${inputClass} font-mono-tabular`}
                />
              </div>

              <div>
                <label className={labelClass}>Category *</label>
                <select
                  value={categories.some((c) => c.id === categoryId) ? categoryId : categories[0]?.id ?? ''}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className={inputClass}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Client / Brand</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={client}
                    onChange={(e) => setClient(e.target.value)}
                    placeholder="Optional"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Year *</label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className={`${inputClass} font-mono-tabular`}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className={labelClass}>Short Gallery Description *</label>
              <textarea
                rows={2}
                required
                maxLength={400}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center pt-2">
              <div>
                <label className={labelClass}>Visibility Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  className={inputClass}
                >
                  <option value="draft">Draft (Private)</option>
                  <option value="published">Published (Public)</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Display Order</label>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setSortOrder(Number.isFinite(n) ? n : 0);
                  }}
                  className={`${inputClass} font-mono-tabular`}
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-[#170000] dark:text-[#F7F2F2] pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="w-4 h-4 accent-[#AA0000]"
                />
                <span>Feature on Homepage</span>
              </label>
            </div>
          </section>

          {/* Cover & Ordered Gallery Images */}
          <section className={`${cardClass} space-y-6`}>
            <h3 className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
              Cover &amp; Gallery Media
            </h3>

            <div className="space-y-3">
              <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">Cover Image</label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  maxLength={2000}
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="Select or upload cover image..."
                  className={`${inputClass} flex-1`}
                />
                <button
                  type="button"
                  onClick={() => setPickerTarget('cover')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000] text-xs font-semibold text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer shrink-0"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>Choose / Upload Cover</span>
                </button>
              </div>
              {sanitizeImageUrl(coverImageUrl) && (
                <div className="inline-flex flex-col sm:flex-row sm:items-end gap-3">
                  <img
                    src={sanitizeImageUrl(coverImageUrl)}
                    alt="Cover preview"
                    referrerPolicy="no-referrer"
                    className="h-44 w-auto rounded-xl object-cover border border-[#690000]/15 dark:border-white/10"
                  />
                  <button
                    type="button"
                    onClick={() => setCoverImageUrl('')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000] hover:text-[#AA0000] text-xs font-medium text-[#5E4A4A] dark:text-[#B8A6A6] rounded-lg cursor-pointer self-start sm:self-end"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Cover</span>
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-4 pt-4 border-t border-[#690000]/10 dark:border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#170000] dark:text-[#F7F2F2]">
                    Gallery Images ({galleryItems.length}/16)
                  </p>
                  <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
                    Upload or select multiple mockups at once and arrange their exact display order.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {galleryItems.length > 0 && (
                    confirmClearGallery ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setGalleryItems([]);
                            setConfirmClearGallery(false);
                          }}
                          className="px-3 py-2 bg-[#AA0000] text-white text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          Confirm Clear All
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearGallery(false)}
                          className="px-2.5 py-2 text-xs text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearGallery(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000] hover:text-[#AA0000] text-xs font-medium text-[#5E4A4A] dark:text-[#B8A6A6] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear Gallery</span>
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    disabled={galleryItems.length >= 16}
                    onClick={() => {
                      setConfirmClearGallery(false);
                      setPickerTarget('gallery');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#690000] hover:bg-[#AA0000] disabled:opacity-40 text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Gallery Images</span>
                  </button>
                </div>
              </div>

              {galleryItems.length > 0 && (
                <div className="space-y-3">
                  {galleryItems.map((item, idx) => (
                    <div
                      key={`${item.url}-${idx}`}
                      className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/12 rounded-xl"
                    >
                      {sanitizeImageUrl(item.url) ? (
                        <img
                          src={sanitizeImageUrl(item.url)}
                          alt={item.caption || `Gallery ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-24 h-16 object-cover rounded-lg shrink-0"
                        />
                      ) : (
                        <div className="w-24 h-16 rounded-lg bg-[#690000]/10 shrink-0" />
                      )}
                      <input
                        type="text"
                        maxLength={300}
                        value={item.caption ?? ''}
                        onChange={(e) => {
                          const next = [...galleryItems];
                          next[idx] = { ...next[idx], caption: e.target.value };
                          setGalleryItems(next);
                        }}
                        placeholder="Optional image caption..."
                        className="flex-1 w-full px-3 py-2 bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/12 rounded-lg text-xs text-[#170000] dark:text-[#F7F2F2]"
                      />
                      <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveGalleryItem(idx, -1)}
                          aria-label={`Move gallery image ${idx + 1} up`}
                          className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === galleryItems.length - 1}
                          onClick={() => moveGalleryItem(idx, 1)}
                          aria-label={`Move gallery image ${idx + 1} down`}
                          className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setGalleryItems(galleryItems.filter((_, i) => i !== idx))
                          }
                          aria-label={`Remove gallery image ${idx + 1}`}
                          className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#AA0000] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Optional Narrative & Branding Sections */}
          <section className={`${cardClass} space-y-5`}>
            <h3 className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
              Case Study Narrative (All Optional)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Project Overview</label>
                <textarea
                  rows={3}
                  maxLength={3000}
                  value={overview}
                  onChange={(e) => setOverview(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Project Objectives</label>
                <textarea
                  rows={3}
                  maxLength={2500}
                  value={objectives}
                  onChange={(e) => setObjectives(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Creative Direction</label>
                <textarea
                  rows={3}
                  maxLength={2500}
                  value={creativeDirection}
                  onChange={(e) => setCreativeDirection(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Design Strategy</label>
                <textarea
                  rows={3}
                  maxLength={2500}
                  value={designStrategy}
                  onChange={(e) => setDesignStrategy(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Logo Presentation</label>
                <textarea
                  rows={2}
                  maxLength={1500}
                  value={logoNotes}
                  onChange={(e) => setLogoNotes(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Typography</label>
                <textarea
                  rows={2}
                  maxLength={1500}
                  value={typographyNotes}
                  onChange={(e) => setTypographyNotes(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Brand Applications &amp; Mockup Notes</label>
              <textarea
                rows={2}
                maxLength={2000}
                value={brandApplications}
                onChange={(e) => setBrandApplications(e.target.value)}
                className={inputClass}
              />
            </div>

            {/* Colour Palette Swatches */}
            <div className="space-y-3 pt-2">
              <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
                Colour Palette Swatches (e.g. #690000 · Deep Crimson)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={60}
                  value={newColorInput}
                  onChange={(e) => setNewColorInput(e.target.value)}
                  placeholder="#AA0000 · Vibrant Scarlet"
                  className="flex-1 px-3.5 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-xs text-[#170000] dark:text-[#F7F2F2]"
                />
                <button
                  type="button"
                  disabled={!newColorInput.trim() || colorPalette.length >= 8}
                  onClick={() => {
                    setColorPalette([...colorPalette, newColorInput.trim()]);
                    setNewColorInput('');
                  }}
                  className="px-4 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000] disabled:opacity-40 text-xs font-medium text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer"
                >
                  Add Swatch
                </button>
              </div>
              {colorPalette.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {colorPalette.map((sw, idx) => (
                    <span
                      key={`${sw}-${idx}`}
                      className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/15 rounded-lg text-xs text-[#170000] dark:text-[#F7F2F2]"
                    >
                      <span>{sw}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setColorPalette(colorPalette.filter((_, i) => i !== idx))
                        }
                        className="text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#AA0000] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Project Performance Metrics (Recharts source) */}
            <div className="space-y-3 pt-4 border-t border-[#690000]/10 dark:border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
                    Performance Metrics ({performanceMetrics.length}/8 — visualized on Case Study page)
                  </label>
                </div>
                <button
                  type="button"
                  disabled={performanceMetrics.length >= 8}
                  onClick={() =>
                    setPerformanceMetrics((prev) => [
                      ...prev,
                      { label: 'Engagement', score: 85, unit: '%' },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000] disabled:opacity-40 text-xs font-medium text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Metric</span>
                </button>
              </div>

              {performanceMetrics.length > 0 && (
                <div className="space-y-2.5">
                  {performanceMetrics.map((metric, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/12 rounded-xl p-2.5"
                    >
                      <input
                        type="text"
                        maxLength={40}
                        value={metric.label}
                        onChange={(e) => {
                          const next = [...performanceMetrics];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setPerformanceMetrics(next);
                        }}
                        placeholder="Metric (e.g. Engagement)"
                        className="col-span-6 px-3 py-2 bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/12 rounded-lg text-xs text-[#170000] dark:text-[#F7F2F2]"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={metric.score}
                        onChange={(e) => {
                          const next = [...performanceMetrics];
                          next[idx] = {
                            ...next[idx],
                            score: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                          };
                          setPerformanceMetrics(next);
                        }}
                        placeholder="0-100"
                        className="col-span-3 px-3 py-2 bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/12 rounded-lg text-xs font-mono-tabular text-[#170000] dark:text-[#F7F2F2]"
                      />
                      <input
                        type="text"
                        maxLength={16}
                        value={metric.unit ?? '%'}
                        onChange={(e) => {
                          const next = [...performanceMetrics];
                          next[idx] = { ...next[idx], unit: e.target.value };
                          setPerformanceMetrics(next);
                        }}
                        placeholder="%"
                        className="col-span-2 px-3 py-2 bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/12 rounded-lg text-xs font-mono-tabular text-[#170000] dark:text-[#F7F2F2]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPerformanceMetrics(performanceMetrics.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove metric"
                        className="col-span-1 p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#AA0000] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000] text-sm font-semibold text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={(e) => handleSave(e, 'published')}
              className="px-5 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-sm font-semibold text-white rounded-lg cursor-pointer"
            >
              Save &amp; Publish
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={(e) => handleSave(e, 'draft')}
              className="px-4 py-2.5 border border-[#690000]/20 dark:border-white/15 text-xs font-medium text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white rounded-lg cursor-pointer"
            >
              Save as Draft
            </button>
          </div>
        </form>

        <MediaPickerModal
          isOpen={pickerTarget !== null}
          defaultFolder="Projects"
          multiple={pickerTarget === 'gallery'}
          maxSelect={pickerTarget === 'gallery' ? Math.max(0, 16 - galleryItems.length) : 1}
          onSelect={(url) => {
            if (pickerTarget === 'cover') setCoverImageUrl(url);
            if (pickerTarget === 'gallery') {
              setGalleryItems((prev) =>
                prev.length >= 16 ? prev : [...prev, { url, caption: '' }]
              );
            }
          }}
          onSelectMultiple={(urls) => {
            if (pickerTarget === 'gallery') {
              setGalleryItems((prev) => {
                const remaining = Math.max(0, 16 - prev.length);
                const additions = urls.slice(0, remaining).map((url) => ({ url, caption: '' }));
                return [...prev, ...additions];
              });
            } else if (pickerTarget === 'cover' && urls[0]) {
              setCoverImageUrl(urls[0]);
            }
          }}
          onMediaDeleted={(deletedUrl) => {
            const safeDeleted = sanitizeImageUrl(deletedUrl);
            if (!safeDeleted) return;
            if (sanitizeImageUrl(coverImageUrl) === safeDeleted) {
              setCoverImageUrl('');
            }
            setGalleryItems((prev) =>
              prev.filter((item) => sanitizeImageUrl(item.url) !== safeDeleted)
            );
          }}
          onClose={() => setPickerTarget(null)}
        />

        {/* Inline Live Preview Modal */}
        {previewProject && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-black/90 overflow-y-auto p-6"
          >
            <div className="max-w-4xl mx-auto bg-white dark:bg-[#170000] border border-[#690000]/25 dark:border-white/15 rounded-2xl p-8 space-y-6">
              <div className="flex items-center justify-between border-b border-[#690000]/15 dark:border-white/10 pb-4">
                <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
                  Case Study Preview ({previewProject.status})
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewProject(null)}
                  className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h2 className="font-display text-3xl font-bold text-[#170000] dark:text-[#F7F2F2]">
                {previewProject.title || 'Untitled Project'}
              </h2>
              <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
                {previewProject.categoryName} &middot; {previewProject.year}
                {previewProject.client ? ` · ${previewProject.client}` : ''}
              </p>
              {sanitizeImageUrl(previewProject.coverImageUrl) && (
                <img
                  src={sanitizeImageUrl(previewProject.coverImageUrl)}
                  alt={previewProject.title}
                  className="w-full max-h-96 object-cover rounded-xl"
                />
              )}
              <p className="text-base text-[#3A2525] dark:text-[#D9CACA]">
                {previewProject.shortDescription}
              </p>
              {previewProject.overview && (
                <div>
                  <h4 className="text-xs font-mono-tabular uppercase text-[#AA0000] dark:text-[#E84848] mb-1">
                    Overview
                  </h4>
                  <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6] whitespace-pre-line">
                    {previewProject.overview}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
            Projects
          </h2>
          <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
            Create, edit, feature, reorder, and publish graphic design case studies.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {actionError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-[#AA0000]/12 border border-[#AA0000]/40 text-xs text-[#170000] dark:text-[#F7F2F2]"
        >
          {actionError}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#690000]/15 dark:border-white/10">
        <div className="flex gap-1.5">
          {(['all', 'published', 'draft'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg capitalize cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#690000] text-white'
                  : 'bg-white dark:bg-[#170000] text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white border border-[#690000]/15 dark:border-white/10'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#5E4A4A] dark:text-[#B8A6A6] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="w-full pl-9 pr-3 py-2 bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/12 rounded-lg text-xs text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
          />
        </div>
      </div>

      {/* Table / List */}
      <div className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl overflow-hidden divide-y divide-[#690000]/10 dark:divide-white/10 shadow-sm">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
            No projects match your current filter.
          </div>
        ) : (
          filtered.map((proj, idx) => (
            <div
              key={proj.id}
              className="p-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#690000]/[0.03] dark:hover:bg-white/[0.02]"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-20 h-14 rounded-lg bg-[#FAF6F6] dark:bg-[#100000] overflow-hidden shrink-0">
                  {sanitizeImageUrl(proj.coverImageUrl) ? (
                    <img
                      src={sanitizeImageUrl(proj.coverImageUrl)}
                      alt={proj.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm text-[#170000] dark:text-[#F7F2F2] truncate">
                    {proj.title}
                  </p>
                  <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-0.5 truncate">
                    {proj.categoryName} &middot;{' '}
                    <span className="font-mono-tabular">{proj.year}</span> &middot;{' '}
                    <span
                      className={
                        proj.status === 'published'
                          ? 'text-[#170000] dark:text-[#F7F2F2]'
                          : 'text-[#AA0000] dark:text-[#E84848]'
                      }
                    >
                      {proj.status === 'published' ? 'Published' : 'Draft'}
                    </span>
                    {proj.featured ? ' · Featured' : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-end lg:self-center shrink-0">
                <button
                  type="button"
                  onClick={() => quickToggleStatus(proj)}
                  className="px-2.5 py-1.5 text-xs bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/15 dark:border-white/12 hover:border-[#AA0000] text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer"
                >
                  {proj.status === 'published' ? 'Unpublish' : 'Publish'}
                </button>
                <button
                  type="button"
                  onClick={() => quickToggleFeatured(proj)}
                  aria-label="Toggle featured"
                  className={`p-2 rounded-lg cursor-pointer ${
                    proj.featured
                      ? 'text-[#AA0000] dark:text-[#E84848]'
                      : 'text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white'
                  }`}
                >
                  <Star className="w-4 h-4" fill={proj.featured ? 'currentColor' : 'none'} />
                </button>
                <a
                  href={`/projects/${encodeURIComponent(proj.slug)}?preview=1`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Preview ${proj.title}`}
                  className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white"
                >
                  <Eye className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveOrder(idx, -1)}
                  aria-label="Move project up"
                  className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === filtered.length - 1}
                  onClick={() => moveOrder(idx, 1)}
                  aria-label="Move project down"
                  className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(proj)}
                  aria-label={`Edit ${proj.title}`}
                  className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>

                {confirmDeleteId === proj.id ? (
                  <div className="flex items-center gap-1.5 ml-1">
                    <button
                      type="button"
                      onClick={async () => {
                        setActionError(null);
                        try {
                          await deleteProject(proj.id);
                          setConfirmDeleteId(null);
                        } catch (err) {
                          setActionError(
                            err instanceof Error ? err.message : 'Unable to delete project.'
                          );
                        }
                      }}
                      className="px-2.5 py-1 bg-[#AA0000] text-white text-xs rounded cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1 text-xs text-[#5E4A4A] dark:text-[#B8A6A6] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(proj.id)}
                    aria-label={`Delete ${proj.title}`}
                    className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#AA0000] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
