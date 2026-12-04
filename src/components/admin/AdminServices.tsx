import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { ServiceItem } from '../../types/portfolio';
import { MediaPickerModal } from './MediaPickerModal';

const ICON_CHOICES = [
  'Compass',
  'Layers',
  'Sparkles',
  'Globe',
  'LayoutGrid',
  'BookOpen',
  'Image',
  'Film',
];

export const AdminServices: React.FC = () => {
  const { services, saveService, deleteService } = usePortfolio();

  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [iconName, setIconName] = useState('Layers');
  const [sortOrder, setSortOrder] = useState(1);
  const [visible, setVisible] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openNew = () => {
    const nextOrder = services.length + 1;
    setEditing({
      id: `srv-${Date.now()}`,
      title: '',
      description: '',
      imageUrl: '',
      iconName: 'Layers',
      sortOrder: nextOrder,
      visible: true,
    });
    setTitle('');
    setDescription('');
    setImageUrl('');
    setIconName('Layers');
    setSortOrder(nextOrder);
    setVisible(true);
  };

  const openEdit = (srv: ServiceItem) => {
    setEditing(srv);
    setTitle(srv.title);
    setDescription(srv.description);
    setImageUrl(srv.imageUrl ?? '');
    setIconName(srv.iconName ?? 'Layers');
    setSortOrder(srv.sortOrder);
    setVisible(srv.visible);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!title.trim() || !description.trim()) {
      setErrorMsg('Please enter both a service title and description before saving.');
      return;
    }
    setErrorMsg(null);
    setSaving(true);
    try {
      await saveService({
        id: editing.id,
        title: title.trim(),
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        iconName,
        sortOrder,
        visible,
      });
      setEditing(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save service.');
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (srv: ServiceItem) => {
    setErrorMsg(null);
    try {
      await saveService({ ...srv, visible: !srv.visible });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update service visibility.');
    }
  };

  const moveOrder = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= services.length) return;
    setErrorMsg(null);
    const current = services[idx];
    const swap = services[targetIdx];
    try {
      await Promise.all([
        saveService({ ...current, sortOrder: swap.sortOrder }),
        saveService({ ...swap, sortOrder: current.sortOrder }),
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reorder services.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
            Services
          </h2>
          <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
            Add, edit, reorder, or hide services shown on the public Services page.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Service</span>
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

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-[#170000] border border-[#AA0000]/40 rounded-2xl p-6 space-y-4 shadow-sm"
        >
          <h3 className="font-display text-lg font-semibold text-[#170000] dark:text-[#F7F2F2]">
            {editing.title ? `Edit Service: ${editing.title}` : 'New Service'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
                Service Title
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Brand Identity Design"
                className="w-full px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">Icon</label>
              <select
                value={iconName}
                onChange={(e) => setIconName(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
              >
                {ICON_CHOICES.map((ic) => (
                  <option key={ic} value={ic}>
                    {ic}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              required
              maxLength={1200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
                Optional Visual URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={2000}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Select from Media Library or leave empty"
                  className="flex-1 px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
                />
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000] text-xs text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer shrink-0"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>Media</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex-1">
                <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
                  Order
                </label>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setSortOrder(Number.isFinite(n) ? n : 0);
                  }}
                  className="w-full px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] font-mono-tabular"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#170000] dark:text-[#F7F2F2] pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => setVisible(e.target.checked)}
                  className="accent-[#AA0000]"
                />
                <span>Visible</span>
              </label>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Service'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 text-xs text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl overflow-hidden divide-y divide-[#690000]/10 dark:divide-white/10 shadow-sm">
        {services.map((srv, idx) => (
          <div
            key={srv.id}
            className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#690000]/[0.03] dark:hover:bg-white/[0.02]"
          >
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-3">
                <span className="font-mono-tabular text-xs text-[#AA0000] dark:text-[#E84848]">
                  {String(srv.sortOrder).padStart(2, '0')}
                </span>
                <p className="font-medium text-sm text-[#170000] dark:text-[#F7F2F2]">{srv.title}</p>
                <span className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
                  {srv.visible ? 'Visible' : 'Hidden'}
                </span>
              </div>
              <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] line-clamp-2">
                {srv.description}
              </p>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                type="button"
                onClick={() => toggleVisibility(srv)}
                aria-label={srv.visible ? 'Hide service' : 'Show service'}
                className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white cursor-pointer"
              >
                {srv.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveOrder(idx, -1)}
                aria-label="Move service up"
                className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white disabled:opacity-30 cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={idx === services.length - 1}
                onClick={() => moveOrder(idx, 1)}
                aria-label="Move service down"
                className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white disabled:opacity-30 cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openEdit(srv)}
                aria-label={`Edit ${srv.title}`}
                className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
              </button>

              {confirmDeleteId === srv.id ? (
                <div className="flex items-center gap-1.5 ml-2">
                  <button
                    type="button"
                    onClick={async () => {
                      setErrorMsg(null);
                      try {
                        await deleteService(srv.id);
                        setConfirmDeleteId(null);
                      } catch (err) {
                        setErrorMsg(err instanceof Error ? err.message : 'Unable to delete service.');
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
                  onClick={() => setConfirmDeleteId(srv.id)}
                  aria-label={`Delete ${srv.title}`}
                  className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#AA0000] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <MediaPickerModal
        isOpen={pickerOpen}
        defaultFolder="Services"
        onSelect={(url) => setImageUrl(url)}
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
};
