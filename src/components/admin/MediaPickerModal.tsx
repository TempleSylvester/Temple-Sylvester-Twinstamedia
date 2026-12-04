import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Image as ImageIcon, Search, Trash2, Upload, X } from 'lucide-react';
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

interface MediaPickerModalProps {
  isOpen: boolean;
  defaultFolder?: string;
  multiple?: boolean;
  maxSelect?: number;
  onSelect: (url: string) => void;
  onSelectMultiple?: (urls: string[]) => void;
  onMediaDeleted?: (deletedUrl: string) => void;
  onClose: () => void;
}

export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  isOpen,
  defaultFolder = 'Projects',
  multiple = false,
  maxSelect,
  onSelect,
  onSelectMultiple,
  onMediaDeleted,
  onClose,
}) => {
  const { mediaAssets, projects, saveMediaRecord, deleteMediaRecord, user } = usePortfolio();
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<{ current: number; total: number } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [customUrl, setCustomUrl] = useState('');
  const [selectedUrls, setSelectedUrls] = useState<string[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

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
    if (isOpen && user) {
      warmUpUploadSession(defaultFolder);
    }
    if (!isOpen) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      setSelectedUrls([]);
      setErrorMsg(null);
      setNoticeMsg(null);
      setCustomUrl('');
      setSearch('');
      setUploadStatus(null);
      setProgress(0);
      setUploading(false);
      setConfirmDeleteId(null);
      setDeletingId(null);
      setConfirmBulkDelete(false);
      setBulkDeleting(false);
    }
  }, [isOpen, user, defaultFolder]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mediaAssets.filter(
      (m) =>
        !q ||
        m.name.toLowerCase().includes(q) ||
        (m.folder ?? '').toLowerCase().includes(q) ||
        (m.alt ?? '').toLowerCase().includes(q)
    );
  }, [mediaAssets, search]);

  const deletableSelectedAssets = useMemo(() => {
    if (selectedUrls.length === 0) return [];
    const selectedSet = new Set(selectedUrls);
    return mediaAssets.filter((asset) => {
      const safe = sanitizeImageUrl(asset.url);
      return Boolean(safe && selectedSet.has(safe) && !publishedImageUrls.has(safe));
    });
  }, [mediaAssets, selectedUrls, publishedImageUrls]);

  if (!isOpen) return null;

  const handleClose = () => {
    abortControllerRef.current?.abort();
    onClose();
  };

  const handleCancelUpload = () => {
    if (!abortControllerRef.current) return;
    abortControllerRef.current.abort();
  };

  const commitUrls = (urls: string[]) => {
    const clean = urls.filter(Boolean);
    if (clean.length === 0) return;
    if (multiple && onSelectMultiple) {
      onSelectMultiple(clean);
    } else {
      onSelect(clean[0]);
    }
    onClose();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFiles = Array.from(e.target.files ?? []);
    if (!rawFiles.length) return;
    if (!user) {
      setErrorMsg('Please sign in with an authorized studio account to upload images.');
      e.target.value = '';
      return;
    }

    if (multiple && typeof maxSelect === 'number' && maxSelect <= 0) {
      setErrorMsg('Selection limit reached. Remove an image before adding more.');
      e.target.value = '';
      return;
    }

    let filesToUpload = multiple ? rawFiles : [rawFiles[0]];
    setNoticeMsg(null);
    if (multiple && typeof maxSelect === 'number' && rawFiles.length > maxSelect) {
      filesToUpload = rawFiles.slice(0, maxSelect);
      setNoticeMsg(
        `Only the first ${maxSelect} image${maxSelect === 1 ? '' : 's'} were queued to stay within the selection limit.`
      );
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setErrorMsg(null);
    setConfirmDeleteId(null);
    setConfirmBulkDelete(false);
    setUploading(true);
    setProgress(0);

    const orderedUrls: Array<string | undefined> = new Array(filesToUpload.length);
    const fileProgress = new Array(filesToUpload.length).fill(0);
    const failures: string[] = [];
    let completedCount = 0;
    let wasCancelled = false;

    const updateAggregateProgress = () => {
      const sum = fileProgress.reduce((acc, val) => acc + val, 0);
      setProgress(Math.round(sum / filesToUpload.length));
    };

    setUploadStatus({ current: 1, total: filesToUpload.length });

    try {
      await runWithConcurrency(
        filesToUpload,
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
              current: Math.min(completedCount + 1, filesToUpload.length),
              total: filesToUpload.length,
            });
            updateAggregateProgress();
            return;
          }

          try {
            const uploaded = await uploadImageToStorage(
              file,
              defaultFolder,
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
              folder: defaultFolder,
              uploadedBy: user.uid,
            });
            orderedUrls[index] = uploaded.url;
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
              current: Math.min(completedCount + 1, filesToUpload.length),
              total: filesToUpload.length,
            });
            updateAggregateProgress();
          }
        },
        controller.signal
      );

      if (controller.signal.aborted) {
        wasCancelled = true;
      }

      const uploadedUrls = orderedUrls.filter((u): u is string => Boolean(u));

      if (wasCancelled) {
        if (uploadedUrls.length > 0) {
          if (multiple && onSelectMultiple) {
            onSelectMultiple(uploadedUrls);
          } else {
            onSelect(uploadedUrls[0]);
          }
          setNoticeMsg(
            `Upload cancelled. ${uploadedUrls.length} completed image${
              uploadedUrls.length === 1 ? ' was' : 's were'
            } saved before cancelling.`
          );
        } else {
          setNoticeMsg('Upload cancelled.');
        }
        return;
      }

      if (uploadedUrls.length > 0 && failures.length === 0) {
        commitUrls(uploadedUrls);
        return;
      }

      if (uploadedUrls.length > 0) {
        if (multiple && onSelectMultiple) {
          onSelectMultiple(uploadedUrls);
        } else {
          onSelect(uploadedUrls[0]);
        }
        setNoticeMsg(
          `${uploadedUrls.length} image${uploadedUrls.length === 1 ? ' was' : 's were'} uploaded and added.`
        );
      }

      if (failures.length > 0) {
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

  const handleDeleteAsset = async (asset: MediaAssetItem) => {
    const safeUrl = sanitizeImageUrl(asset.url);
    if (safeUrl && publishedImageUrls.has(safeUrl)) {
      setErrorMsg('Images used in a published project cannot be deleted here.');
      setConfirmDeleteId(null);
      return;
    }

    setErrorMsg(null);
    setNoticeMsg(null);
    setDeletingId(asset.id);
    try {
      await deleteImageFromStorage(asset.storagePath);
      await deleteMediaRecord(asset.id);
      if (safeUrl) {
        setSelectedUrls((prev) => prev.filter((u) => u !== safeUrl));
        onMediaDeleted?.(safeUrl);
      }
      setConfirmDeleteId(null);
      setNoticeMsg(`Deleted "${asset.name}" from Media Library.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete image.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleBulkDeleteUnpublished = async () => {
    if (deletableSelectedAssets.length === 0) return;
    setErrorMsg(null);
    setNoticeMsg(null);
    setBulkDeleting(true);
    let deletedCount = 0;
    try {
      for (const asset of deletableSelectedAssets) {
        await deleteImageFromStorage(asset.storagePath);
        await deleteMediaRecord(asset.id);
        const safeUrl = sanitizeImageUrl(asset.url);
        if (safeUrl) {
          onMediaDeleted?.(safeUrl);
        }
        deletedCount++;
      }
      const deletedUrlSet = new Set(
        deletableSelectedAssets.map((a) => sanitizeImageUrl(a.url)).filter(Boolean)
      );
      setSelectedUrls((prev) => prev.filter((u) => !deletedUrlSet.has(u)));
      setConfirmBulkDelete(false);
      setNoticeMsg(
        `Deleted ${deletedCount} unpublished image${deletedCount === 1 ? '' : 's'} from Media Library.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to delete one or more selected images.'
      );
    } finally {
      setBulkDeleting(false);
    }
  };

  const toggleSelectExisting = (thumbUrl: string) => {
    if (!multiple) {
      onSelect(thumbUrl);
      onClose();
      return;
    }

    setErrorMsg(null);
    setNoticeMsg(null);
    setConfirmBulkDelete(false);
    setSelectedUrls((prev) => {
      if (prev.includes(thumbUrl)) {
        return prev.filter((u) => u !== thumbUrl);
      }
      if (typeof maxSelect === 'number' && prev.length >= maxSelect) {
        setNoticeMsg(
          `You can add up to ${maxSelect} more image${maxSelect === 1 ? '' : 's'} to this gallery.`
        );
        return prev;
      }
      return [...prev, thumbUrl];
    });
  };

  const uploadButtonLabel = uploading
    ? uploadStatus && uploadStatus.total > 1
      ? `Uploading ${uploadStatus.current}/${uploadStatus.total} (${progress}%)`
      : `Uploading ${progress}%`
    : multiple
      ? 'Upload New Images'
      : 'Upload New Image';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={multiple ? 'Select or upload images' : 'Select or upload media'}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-[#170000] border border-[#690000]/25 dark:border-white/15 rounded-2xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-[#690000]/15 dark:border-white/10 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#170000] dark:text-[#F7F2F2]">
              {multiple ? 'Select or Upload Images' : 'Select or Upload Image'}
            </h2>
            {multiple && (
              <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-0.5">
                Upload any number of images of any size at once, or select multiple items from your Media Library
                {typeof maxSelect === 'number' ? ` (${maxSelect} slot${maxSelect === 1 ? '' : 's'} remaining)` : ''}.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg hover:bg-[#690000]/10 dark:hover:bg-white/10 flex items-center justify-center text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {!isCloudinaryConfigured && !errorMsg && (
            <div
              role="status"
              className="p-3 rounded-lg bg-[#690000]/8 dark:bg-[#690000]/20 border border-[#690000]/25 dark:border-[#AA0000]/35 text-xs text-[#4D2D2D] dark:text-[#DCC8C8] leading-relaxed"
            >
              Add <span className="font-mono-tabular font-semibold">VITE_CLOUDINARY_CLOUD_NAME</span> and{' '}
              <span className="font-mono-tabular font-semibold">VITE_CLOUDINARY_UPLOAD_PRESET</span> in your hosting settings to enable direct uploads, or paste an image URL below.
            </div>
          )}

          {noticeMsg && (
            <div
              role="status"
              className="p-3 rounded-lg bg-[#690000]/10 border border-[#690000]/30 text-xs text-[#170000] dark:text-[#F7F2F2]"
            >
              {noticeMsg}
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[#AA0000]/12 border border-[#AA0000]/40 text-xs text-[#170000] dark:text-[#F7F2F2]"
            >
              {errorMsg}
            </div>
          )}

          {/* Upload & Search Row */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <label
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  uploading ? 'opacity-90 cursor-wait' : 'cursor-pointer'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>{uploadButtonLabel}</span>
                <input
                  type="file"
                  multiple={multiple}
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  disabled={uploading}
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>

              {uploading && (
                <button
                  type="button"
                  onClick={handleCancelUpload}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#AA0000]/50 hover:bg-[#AA0000] hover:text-white text-[#AA0000] dark:text-[#E84848] text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel Upload</span>
                </button>
              )}
            </div>

            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-[#5E4A4A] dark:text-[#B8A6A6] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter uploaded media..."
                className="w-full pl-9 pr-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-xs text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
              />
            </div>
          </div>

          {/* Direct URL Option */}
          <div className="flex gap-2">
            <input
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="Or paste an image URL..."
              className="flex-1 px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-xs text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
            />
            <button
              type="button"
              disabled={!sanitizeImageUrl(customUrl)}
              onClick={() => {
                const safe = sanitizeImageUrl(customUrl);
                if (!safe) return;
                commitUrls([safe]);
              }}
              className="px-4 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000] disabled:opacity-40 text-xs font-medium text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              Use URL
            </button>
          </div>

          {/* Existing Media Grid */}
          {filtered.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-[#690000]/20 dark:border-white/15 rounded-xl">
              <ImageIcon className="w-8 h-8 text-[#7D6666] dark:text-[#8E7A7A] mx-auto mb-2" />
              <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
                No uploaded images in your Media Library yet.
              </p>
              <p className="text-xs text-[#7D6666] dark:text-[#8E7A7A] mt-1">
                {multiple
                  ? 'Upload one or more images above, or paste an image URL to add them to this project.'
                  : 'Upload an image above or paste an image URL to add it to your Media Library.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {filtered.map((item) => {
                const thumbUrl = sanitizeImageUrl(item.url);
                const selectedIdx = thumbUrl ? selectedUrls.indexOf(thumbUrl) : -1;
                const isSelected = selectedIdx !== -1;
                const usedInPublished = Boolean(thumbUrl && publishedImageUrls.has(thumbUrl));
                const isConfirmingDelete = confirmDeleteId === item.id;
                const isDeletingThis = deletingId === item.id;

                return (
                  <div
                    key={item.id}
                    className={`group relative text-left bg-[#FAF6F6] dark:bg-[#100000] border rounded-xl overflow-hidden transition-colors flex flex-col ${
                      isSelected
                        ? 'border-[#AA0000] ring-2 ring-[#AA0000]/35'
                        : 'border-[#690000]/15 dark:border-white/12 hover:border-[#AA0000]'
                    }`}
                  >
                    {multiple && isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute top-2 right-2 z-10 pointer-events-none inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#AA0000] text-white text-[11px] font-mono-tabular font-semibold shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}

                    {usedInPublished && (
                      <span
                        title="In use on a published project"
                        className="absolute top-2 left-2 z-10 pointer-events-none px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-mono-tabular uppercase tracking-wider"
                      >
                        Published
                      </span>
                    )}

                    <button
                      type="button"
                      aria-pressed={multiple ? isSelected : undefined}
                      onClick={() => {
                        if (!thumbUrl || isConfirmingDelete) return;
                        toggleSelectExisting(thumbUrl);
                      }}
                      className="text-left flex-1 flex flex-col cursor-pointer focus:outline-none"
                    >
                      <div className="aspect-[4/3] w-full bg-[#690000]/10 dark:bg-[#0D0000] overflow-hidden">
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={item.alt || item.name}
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ImageIcon className="w-6 h-6 text-[#7D6666] dark:text-[#8E7A7A]" />
                          </div>
                        )}
                      </div>
                      <div className="p-2.5 pb-1.5 w-full">
                        <p className="text-xs text-[#170000] dark:text-[#F7F2F2] truncate">
                          {item.name}
                        </p>
                      </div>
                    </button>

                    <div className="px-2.5 pb-2.5 flex items-center justify-between gap-2">
                      {isConfirmingDelete ? (
                        <div className="flex items-center justify-between gap-1.5 w-full pt-1 border-t border-[#690000]/10 dark:border-white/10">
                          <span className="text-[11px] text-[#AA0000] dark:text-[#E84848] truncate">
                            Delete?
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={isDeletingThis}
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteId(null);
                              }}
                              className="px-1.5 py-0.5 text-[11px] text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white cursor-pointer"
                            >
                              No
                            </button>
                            <button
                              type="button"
                              disabled={isDeletingThis}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleDeleteAsset(item);
                              }}
                              className="px-2 py-0.5 bg-[#AA0000] hover:bg-[#690000] disabled:opacity-50 text-white text-[11px] font-medium rounded cursor-pointer"
                            >
                              {isDeletingThis ? '...' : 'Yes'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="text-[11px] text-[#7D6666] dark:text-[#8E7A7A] truncate">
                            {item.folder || 'General'}
                            {!usedInPublished ? ' · Unpublished' : ''}
                          </p>
                          {!usedInPublished && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteId(item.id);
                              }}
                              aria-label={`Delete unpublished image ${item.name}`}
                              title="Delete unpublished image"
                              className="p-1 text-[#7D6666] dark:text-[#8E7A7A] hover:text-[#AA0000] dark:hover:text-[#E84848] rounded cursor-pointer shrink-0 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {multiple && (
          <div className="px-6 py-3.5 border-t border-[#690000]/15 dark:border-white/10 bg-[#FAF6F6] dark:bg-[#100000] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs font-mono-tabular text-[#5E4A4A] dark:text-[#B8A6A6]">
                {selectedUrls.length} image{selectedUrls.length === 1 ? '' : 's'} selected
              </p>

              {deletableSelectedAssets.length > 0 && (
                confirmBulkDelete ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-[#AA0000] dark:text-[#E84848]">
                      Delete {deletableSelectedAssets.length} unpublished?
                    </span>
                    <button
                      type="button"
                      disabled={bulkDeleting}
                      onClick={() => void handleBulkDeleteUnpublished()}
                      className="px-2.5 py-1 bg-[#AA0000] hover:bg-[#690000] disabled:opacity-50 text-white text-[11px] font-semibold rounded cursor-pointer"
                    >
                      {bulkDeleting ? 'Deleting...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      disabled={bulkDeleting}
                      onClick={() => setConfirmBulkDelete(false)}
                      className="px-2 py-1 text-[11px] text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmBulkDelete(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#AA0000]/35 hover:bg-[#AA0000] hover:text-white text-[#AA0000] dark:text-[#E84848] text-xs font-medium rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Unpublished ({deletableSelectedAssets.length})</span>
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-2">
              {selectedUrls.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedUrls([]);
                    setConfirmBulkDelete(false);
                  }}
                  className="px-3 py-2 text-xs text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="px-3.5 py-2 border border-[#690000]/20 dark:border-white/15 rounded-lg text-xs text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={selectedUrls.length === 0}
                onClick={() => commitUrls(selectedUrls)}
                className="px-4 py-2 bg-[#690000] hover:bg-[#AA0000] disabled:opacity-40 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Add Selected ({selectedUrls.length})
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
