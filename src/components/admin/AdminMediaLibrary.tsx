import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Image as ImageIcon, Search, Trash2, Upload, X } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import {
  deleteImageFromStorage,
  isCloudinaryConfigured,
  isUploadCancelledError,
  runWithConcurrency,
  uploadImageToStorage,
  validateImageFile,
  warmUpUploadSession,
} from '../../lib/storageUpload';
import { sanitizeImageUrl } from '../../lib/urlSafety';
import { MediaAssetItem } from '../../types/portfolio';

const FOLDERS = ['All', 'Projects', 'Services', 'Profile', 'Brand', 'SEO', 'General'];

export const AdminMediaLibrary: React.FC = () => {
  const { mediaAssets, projects, saveMediaRecord, deleteMediaRecord, user } = usePortfolio();

  const [folderFilter, setFolderFilter] = useState('All');
  const [uploadFolder, setUploadFolder] = useState('Projects');
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<{ current: number; total: number } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewAsset, setPreviewAsset] = useState<MediaAssetItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const publishedImageUrls = useMemo(() => {
    const urls = new Set<string>();
    for (const proj of projects) {
      if (proj.status !== 'published') continue;
      const cover = sanitizeImageUrl(proj.coverImageUrl);
      if (cover) urls.add(cover);
      for (const item of proj.galleryItems ?? []) {
        const galleryUrl = sanitizeImageUrl(item.url);
        if (galleryUrl) urls.add(galleryUrl);
      }
    }
    return urls;
  }, [projects]);

  useEffect(() => {
    if (user) {
      warmUpUploadSession(uploadFolder);
    }
  }, [user, uploadFolder]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mediaAssets.filter((m) => {
      const matchesFolder = folderFilter === 'All' || (m.folder || 'General') === folderFilter;
      const matchesQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        (m.alt ?? '').toLowerCase().includes(q) ||
        (m.folder ?? '').toLowerCase().includes(q);
      return matchesFolder && matchesQuery;
    });
  }, [mediaAssets, folderFilter, search]);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    if (!user) {
      setErrorMsg('Please sign in with an authorized studio account to upload images.');
      e.target.value = '';
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setErrorMsg(null);
    setNoticeMsg(null);
    setUploading(true);

    const fileProgress = new Array(files.length).fill(0);
    const failures: string[] = [];
    let uploadedCount = 0;
    let completedCount = 0;
    let wasCancelled = false;

    const updateAggregateProgress = () => {
      const sum = fileProgress.reduce((acc, val) => acc + val, 0);
      setProgress(Math.round(sum / files.length));
    };

    setProgress(0);
    setUploadStatus({ current: 1, total: files.length });

    try {
      await runWithConcurrency(
        files,
        4,
        async (file, index) => {
          if (controller.signal.aborted) {
            wasCancelled = true;
            return;
          }

          const validationError = validateImageFile(file);
          if (validationError) {
            failures.push(`${file.name}: ${validationError}`);
            fileProgress[index] = 100;
            completedCount++;
            setUploadStatus({
              current: Math.min(completedCount + 1, files.length),
              total: files.length,
            });
            updateAggregateProgress();
            return;
          }

          try {
            const uploaded = await uploadImageToStorage(
              file,
              uploadFolder,
              (pct) => {
                fileProgress[index] = pct;
                updateAggregateProgress();
              },
              controller.signal
            );
            if (controller.signal.aborted) {
              wasCancelled = true;
              return;
            }
            const id = `media-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`;
            await saveMediaRecord({
              id,
              name: uploaded.name,
              url: uploaded.url,
              storagePath: uploaded.storagePath,
              mimeType: uploaded.mimeType,
              sizeBytes: uploaded.sizeBytes,
              alt: uploaded.name.replace(/\.[^.]+$/, ''),
              folder: uploadFolder,
              uploadedBy: user.uid,
            });
            uploadedCount++;
            fileProgress[index] = 100;
          } catch (err) {
            if (isUploadCancelledError(err) || controller.signal.aborted) {
              wasCancelled = true;
              return;
            }
            fileProgress[index] = 100;
            failures.push(
              `${file.name}: ${
                err instanceof Error
                  ? err.message
                  : 'Unable to upload this image right now.'
              }`
            );
          } finally {
            completedCount++;
            setUploadStatus({
              current: Math.min(completedCount + 1, files.length),
              total: files.length,
            });
            updateAggregateProgress();
          }
        },
        controller.signal
      );

      if (controller.signal.aborted) {
        wasCancelled = true;
      }

      if (wasCancelled) {
        setNoticeMsg(
          uploadedCount > 0
            ? `Upload cancelled. ${uploadedCount} completed image${uploadedCount === 1 ? ' was' : 's were'} saved.`
            : 'Upload cancelled.'
        );
      } else if (failures.length > 0) {
        setErrorMsg(failures[0]);
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setUploading(false);
      setProgress(0);
      setUploadStatus(null);
      e.target.value = '';
    }
  };

  const handleDelete = async (asset: MediaAssetItem) => {
    setErrorMsg(null);
    try {
      await deleteImageFromStorage(asset.storagePath);
      await deleteMediaRecord(asset.id);
      setConfirmDeleteId(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete media item.');
    }
  };

  const copyUrl = async (asset: MediaAssetItem) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setErrorMsg('Clipboard access is restricted here. Copy the URL directly from the preview.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
            Media Library
          </h2>
          <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
            Upload and organize portfolio photography, mockups, and portraits directly to Cloudinary.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value)}
            aria-label="Target upload folder"
            className="px-3 py-2.5 bg-white dark:bg-[#170000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-xs text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
          >
            {FOLDERS.filter((f) => f !== 'All').map((f) => (
              <option key={f} value={f}>
                Folder: {f}
              </option>
            ))}
          </select>

          <label
            className={`inline-flex items-center gap-2 px-4 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              uploading ? 'opacity-90 cursor-wait' : 'cursor-pointer'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>
              {uploading
                ? uploadStatus && uploadStatus.total > 1
                  ? `Uploading ${uploadStatus.current}/${uploadStatus.total} (${progress}%)`
                  : `Uploading ${progress}%`
                : 'Upload Images'}
            </span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              disabled={uploading}
              onChange={handleUploadFiles}
              className="sr-only"
            />
          </label>

          {uploading && (
            <button
              type="button"
              onClick={() => abortControllerRef.current?.abort()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white dark:bg-[#170000] border border-[#AA0000]/50 hover:bg-[#AA0000] hover:text-white text-[#AA0000] dark:text-[#E84848] text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel Upload</span>
            </button>
          )}
        </div>
      </div>

      {!isCloudinaryConfigured && !errorMsg && (
        <div
          role="status"
          className="p-4 rounded-xl bg-[#690000]/8 dark:bg-[#690000]/20 border border-[#690000]/25 dark:border-[#AA0000]/35 text-xs text-[#4D2D2D] dark:text-[#DCC8C8] leading-relaxed"
        >
          Cloudinary direct upload needs <span className="font-mono-tabular font-semibold">VITE_CLOUDINARY_CLOUD_NAME</span> and{' '}
          <span className="font-mono-tabular font-semibold">VITE_CLOUDINARY_UPLOAD_PRESET</span> (unsigned) in your hosting environment variables. You can also paste any direct image URL inside project, service, or profile editors.
        </div>
      )}

      {noticeMsg && (
        <div
          role="status"
          className="p-4 rounded-xl bg-[#690000]/10 border border-[#690000]/30 text-sm text-[#170000] dark:text-[#F7F2F2]"
        >
          {noticeMsg}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-[#AA0000]/12 border border-[#AA0000]/40 text-sm text-[#170000] dark:text-[#F7F2F2]"
        >
          {errorMsg}
        </div>
      )}

      {/* Folder Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#690000]/15 dark:border-white/10">
        <div className="flex flex-wrap gap-1.5">
          {FOLDERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFolderFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                folderFilter === f
                  ? 'bg-[#690000] text-white'
                  : 'bg-white dark:bg-[#170000] text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-[#F7F2F2] border border-[#690000]/15 dark:border-white/10'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#5E4A4A] dark:text-[#B8A6A6] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search images..."
            className="w-full pl-9 pr-3 py-2 bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/12 rounded-lg text-xs text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
          />
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl p-8 shadow-sm">
          <ImageIcon className="w-10 h-10 text-[#7D6666] dark:text-[#8E7A7A] mx-auto mb-3" />
          <p className="font-display text-lg text-[#170000] dark:text-[#F7F2F2] mb-1">
            No media items found
          </p>
          <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
            Upload any number of JPG, PNG, WebP, AVIF, or GIF images of any size.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((asset) => {
            const safeUrl = sanitizeImageUrl(asset.url);
            const usedInPublished = Boolean(safeUrl && publishedImageUrls.has(safeUrl));
            return (
            <div
              key={asset.id}
              className="relative bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-xl overflow-hidden flex flex-col shadow-sm"
            >
              {usedInPublished && (
                <span className="absolute top-2.5 left-2.5 z-10 pointer-events-none px-2 py-0.5 rounded bg-black/75 text-white text-[10px] font-mono-tabular uppercase tracking-wider">
                  Published
                </span>
              )}
              <button
                type="button"
                onClick={() => setPreviewAsset(asset)}
                className="aspect-[4/3] bg-[#FAF6F6] dark:bg-[#100000] overflow-hidden cursor-zoom-in"
              >
                {safeUrl ? (
                  <img
                    src={safeUrl}
                    alt={asset.alt || asset.name}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="w-6 h-6 text-[#7D6666] dark:text-[#8E7A7A]" />
                  </div>
                )}
              </button>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#170000] dark:text-[#F7F2F2] truncate">
                    {asset.name}
                  </p>
                  <p className="text-[11px] font-mono-tabular text-[#5E4A4A] dark:text-[#B8A6A6] mt-0.5">
                    {asset.folder || 'General'} &middot; {(asset.sizeBytes / 1024).toFixed(0)} KB
                    {!usedInPublished ? ' · Unpublished' : ''}
                  </p>
                </div>

                {confirmDeleteId === asset.id ? (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#690000]/10 dark:border-white/10">
                    <span className="text-[11px] text-[#AA0000] dark:text-[#E84848]">
                      Delete file?
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 text-[11px] text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(asset)}
                        className="px-2 py-1 bg-[#AA0000] text-white text-[11px] rounded cursor-pointer"
                      >
                        Confirm
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between pt-2 border-t border-[#690000]/10 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => copyUrl(asset)}
                      className="inline-flex items-center gap-1.5 text-xs text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-[#F7F2F2] cursor-pointer"
                    >
                      {copiedId === asset.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#AA0000] dark:text-[#E84848]" />
                          <span className="text-[#AA0000] dark:text-[#E84848]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(asset.id)}
                      aria-label={`Delete ${asset.name}`}
                      className="p-1.5 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#AA0000] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewAsset && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewAsset(null)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-6"
        >
          <button
            type="button"
            onClick={() => setPreviewAsset(null)}
            aria-label="Close preview"
            className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white/10 hover:bg-[#AA0000] text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="max-w-4xl w-full text-center space-y-3" onClick={(e) => e.stopPropagation()}>
            <img
              src={sanitizeImageUrl(previewAsset.url)}
              alt={previewAsset.alt || previewAsset.name}
              referrerPolicy="no-referrer"
              className="max-h-[78vh] mx-auto object-contain rounded-lg"
            />
            <p className="text-sm text-[#F7F2F2]">{previewAsset.name}</p>
          </div>
        </div>
      )}
    </div>
  );
};
