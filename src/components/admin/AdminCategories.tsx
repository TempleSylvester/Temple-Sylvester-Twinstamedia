import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, Plus, Trash2 } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { CategoryItem } from '../../types/portfolio';

export const AdminCategories: React.FC = () => {
  const { categories, saveCategory, deleteCategory } = usePortfolio();

  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openNew = () => {
    setEditing({
      id: `cat-${Date.now()}`,
      name: '',
      slug: '',
      description: '',
      sortOrder: categories.length + 1,
    });
    setName('');
    setSlug('');
    setDescription('');
    setSortOrder(categories.length + 1);
  };

  const openEdit = (cat: CategoryItem) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description ?? '');
    setSortOrder(cat.sortOrder);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!name.trim()) {
      setErrorMsg('Please enter a category name before saving.');
      return;
    }
    setErrorMsg(null);
    setSaving(true);
    try {
      const resolvedSlug = (slug || name)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      await saveCategory({
        id: editing.id,
        name: name.trim(),
        slug: resolvedSlug || editing.id,
        description: description.trim(),
        sortOrder,
      });
      setEditing(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  };

  const moveOrder = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    setErrorMsg(null);
    const current = categories[idx];
    const swap = categories[targetIdx];
    try {
      await Promise.all([
        saveCategory({ ...current, sortOrder: swap.sortOrder }),
        saveCategory({ ...swap, sortOrder: current.sortOrder }),
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reorder categories.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
            Categories
          </h2>
          <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
            Organize portfolio work into discipline categories shown in public filters.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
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
            {editing.name ? `Edit Category: ${editing.name}` : 'New Category'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
                Category Name
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!editing.name) {
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/(^-|-$)/g, '')
                    );
                  }
                }}
                placeholder="Brand Identity"
                className="w-full px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
                URL Slug
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="brand-identity"
                className="w-full px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] font-mono-tabular focus:outline-none focus:border-[#AA0000]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
                Sort Order
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setSortOrder(Number.isFinite(n) ? n : 0);
                }}
                className="w-full px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] font-mono-tabular focus:outline-none focus:border-[#AA0000]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
              Description
            </label>
            <input
              type="text"
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview of this discipline..."
              className="w-full px-3 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Category'}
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
        {categories.map((cat, idx) => (
          <div
            key={cat.id}
            className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#690000]/[0.03] dark:hover:bg-white/[0.02]"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <span className="font-mono-tabular text-xs text-[#AA0000] dark:text-[#E84848]">
                  {String(cat.sortOrder).padStart(2, '0')}
                </span>
                <p className="font-medium text-sm text-[#170000] dark:text-[#F7F2F2]">{cat.name}</p>
                <span className="font-mono-tabular text-xs text-[#7D6666] dark:text-[#8E7A7A]">
                  /{cat.slug}
                </span>
              </div>
              {cat.description && (
                <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">{cat.description}</p>
              )}
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveOrder(idx, -1)}
                aria-label="Move category up"
                className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white disabled:opacity-30 cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={idx === categories.length - 1}
                onClick={() => moveOrder(idx, 1)}
                aria-label="Move category down"
                className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white disabled:opacity-30 cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openEdit(cat)}
                aria-label={`Edit ${cat.name}`}
                className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-white cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
              </button>

              {confirmDeleteId === cat.id ? (
                <div className="flex items-center gap-1.5 ml-2">
                  <button
                    type="button"
                    onClick={async () => {
                      setErrorMsg(null);
                      try {
                        await deleteCategory(cat.id);
                        setConfirmDeleteId(null);
                      } catch (err) {
                        setErrorMsg(
                          err instanceof Error ? err.message : 'Unable to delete category.'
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
                  onClick={() => setConfirmDeleteId(cat.id)}
                  aria-label={`Delete ${cat.name}`}
                  className="p-2 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#AA0000] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
