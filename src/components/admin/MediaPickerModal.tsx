import React, { useEffect, useMemo, useState } from 'react';
import { Check, Image as ImageIcon, Search, Upload, X } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import {
  isCloudinaryConfigured,
  uploadImageToStorage,
  validateImageFile,
} from '../../lib/storageUpload';
import { sanitizeImageUrl } from '../../lib/urlSafety';

interface MediaPickerModalProps {
  isOpen: boolean;
  defaultFolder?: string;
  multiple?: boolean;
  maxSelect?: number;
  onSelect: (url: string) => void;
  onSelectMultiple?: (urls: string[]) => void;
  onClose: () => void;
}

export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  isOpen,
  defaultFolder = 'Projects',
  multiple = false,
  maxSelect,
  onSelect,
  onSelectMultiple,
  onClose,
}) => {
  const { mediaAssets, saveMediaRecord, user } = usePortfolio();
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<{ current: number; total: number } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [customUrl, setCustomUrl] = useState('');
  const [selectedUrls, setSelectedUrls] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) {
      setSelectedUrls([]);
      setErrorMsg(null);
      setNoticeMsg(null);
      setCustomUrl('');
      setSearch('');
      setUploadStatus(null);
      setProgress(0);
    }
  }, [isOpen]);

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

  if (!isOpen) return null;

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
      setErrorMsg('Gallery limit reached (16 images maximum). Remove an image before adding more.');
      e.target.value = '';
      return;
    }

    let filesToUpload = multiple ? rawFiles : [rawFiles[0]];
    setNoticeMsg(null);
    if (multiple && typeof maxSelect === 'number' && rawFiles.length > maxSelect) {
      filesToUpload = rawFiles.slice(0, maxSelect);
      setNoticeMsg(
        `Only the first ${maxSelect} image${maxSelect === 1 ? '' : 's'} were queued to stay within the 16-image gallery limit.`
      );
    }

    setErrorMsg(null);
    setUploading(true);
    setProgress(0);

    const uploadedUrls: string[] = [];
    const failures: string[] = [];

    try {
      for (let i = 0; i < filesToUpload.length; i++) {
        const file = filesToUpload[i];
        setUploadStatus({ current: i + 1, total: filesToUpload.length });
        setProgress(0);

        const validationError = validateImageFile(file);
        if (validationError) {
          failures.push(`${file.name}: ${validationError}`);
          continue;
        }

        try {
          const uploaded = await uploadImageToStorage(file, defaultFolder, setProgress);
          const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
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
          uploadedUrls.push(uploaded.url);
        } catch (err) {
          failures.push(
            `${file.name}: ${
              err instanceof Error
                ? err.message
                : 'Unable to upload this image right now.'
            }`
          );
        }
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
      setUploading(false);
      setProgress(0);
      setUploadStatus(null);
      e.target.value = '';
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
                Upload multiple images at once or select multiple items from your Media Library
                {typeof maxSelect === 'number' ? ` (${maxSelect} slot${maxSelect === 1 ? '' : 's'} remaining)` : ''}.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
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
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0">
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

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={multiple ? isSelected : undefined}
                    onClick={() => {
                      if (!thumbUrl) return;
                      toggleSelectExisting(thumbUrl);
                    }}
                    className={`group relative text-left bg-[#FAF6F6] dark:bg-[#100000] border rounded-xl overflow-hidden transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#AA0000] ring-2 ring-[#AA0000]/35'
                        : 'border-[#690000]/15 dark:border-white/12 hover:border-[#AA0000]'
                    }`}
                  >
                    {multiple && isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute top-2 right-2 z-10 inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#AA0000] text-white text-[11px] font-mono-tabular font-semibold shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                    <div className="aspect-[4/3] bg-[#690000]/10 dark:bg-[#0D0000] overflow-hidden">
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
                    <div className="p-2.5">
                      <p className="text-xs text-[#170000] dark:text-[#F7F2F2] truncate">{item.name}</p>
                      <p className="text-[11px] text-[#7D6666] dark:text-[#8E7A7A]">
                        {item.folder || 'General'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {multiple && (
          <div className="px-6 py-3.5 border-t border-[#690000]/15 dark:border-white/10 bg-[#FAF6F6] dark:bg-[#100000] flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-mono-tabular text-[#5E4A4A] dark:text-[#B8A6A6]">
              {selectedUrls.length} image{selectedUrls.length === 1 ? '' : 's'} selected
            </p>
            <div className="flex items-center gap-2">
              {selectedUrls.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedUrls([])}
                  className="px-3 py-2 text-xs text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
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
