import React, { useState } from 'react';
import { Check, Eye, EyeOff, Pencil, Plus, Quote, Trash2, X } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { TestimonialItem } from '../../types/portfolio';

export const AdminTestimonials: React.FC = () => {
  const { testimonials, saveTestimonial, deleteTestimonial } = usePortfolio();

  const [editing, setEditing] = useState<TestimonialItem | null>(null);
  const [quote, setQuote] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [company, setCompany] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [visible, setVisible] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openNew = () => {
    setErrorMsg(null);
    setEditing({
      id: `test-${Date.now().toString(36)}`,
      quote: '',
      authorName: '',
      authorRole: '',
      company: '',
      projectTitle: '',
      sortOrder: testimonials.length + 1,
      visible: true,
    });
    setQuote('');
    setAuthorName('');
    setAuthorRole('');
    setCompany('');
    setProjectTitle('');
    setSortOrder(testimonials.length + 1);
    setVisible(true);
  };

  const openEdit = (item: TestimonialItem) => {
    setErrorMsg(null);
    setEditing(item);
    setQuote(item.quote);
    setAuthorName(item.authorName);
    setAuthorRole(item.authorRole);
    setCompany(item.company ?? '');
    setProjectTitle(item.projectTitle ?? '');
    setSortOrder(item.sortOrder);
    setVisible(item.visible);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setErrorMsg(null);

    if (quote.trim().length < 10) {
      setErrorMsg('Quote must be at least 10 characters long.');
      return;
    }
    if (!authorName.trim() || !authorRole.trim()) {
      setErrorMsg('Author name and role are required.');
      return;
    }

    setSaving(true);
    try {
      await saveTestimonial({
        id: editing.id,
        quote: quote.trim().slice(0, 600),
        authorName: authorName.trim().slice(0, 100),
        authorRole: authorRole.trim().slice(0, 120),
        company: company.trim().slice(0, 120),
        projectTitle: projectTitle.trim().slice(0, 120),
        sortOrder: Number(sortOrder) || 0,
        visible,
      });
      setEditing(null);
      setSavedNotice('Testimonial saved to Firestore.');
      window.setTimeout(() => setSavedNotice(null), 2500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save testimonial.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisible = async (item: TestimonialItem) => {
    setErrorMsg(null);
    try {
      await saveTestimonial({
        ...item,
        visible: !item.visible,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update testimonial visibility.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
            Testimonials
          </h2>
          <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
            Curate client quotes displayed in the HomePage auto-playing horizontal carousel.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Testimonial</span>
        </button>
      </div>

      {savedNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-500/12 border border-emerald-500/35 text-xs text-[#170000] dark:text-[#F7F2F2] flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {!editing && errorMsg && (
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
          className="bg-white dark:bg-[#170000] border border-[#AA0000]/40 rounded-2xl p-6 space-y-5 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-[#690000]/10 dark:border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <Quote className="w-4 h-4 text-[#AA0000] dark:text-[#E84848]" />
              <h3 className="font-display text-lg font-semibold text-[#170000] dark:text-[#F7F2F2]">
                {testimonials.some((t) => t.id === editing.id)
                  ? 'Edit Testimonial'
                  : 'New Testimonial'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Close testimonial editor"
              className="p-1.5 text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-[#F7F2F2] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[#AA0000]/12 border border-[#AA0000]/40 text-xs text-[#170000] dark:text-[#F7F2F2]"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">Client Quote *</label>
              <span className="font-mono-tabular text-[11px] text-[#7D6666] dark:text-[#8E7A7A]">
                {quote.length} / 600
              </span>
            </div>
            <textarea
              rows={4}
              required
              maxLength={600}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="Write the client endorsement quote..."
              className="w-full px-3.5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
                Author Name *
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Henrik Lindqvist"
                className="w-full px-3.5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
                Author Role / Title *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                placeholder="Founding Partner"
                className="w-full px-3.5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
                Company / Organization
              </label>
              <input
                type="text"
                maxLength={120}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Aether Architects"
                className="w-full px-3.5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
                Referenced Project
              </label>
              <input
                type="text"
                maxLength={120}
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="Aether Architects — Tactile Identity System"
                className="w-full px-3.5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#690000]/10 dark:border-white/10">
            <div className="flex items-center gap-5">
              <div>
                <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setSortOrder(Number.isFinite(n) ? n : 0);
                  }}
                  className="w-24 px-3 py-1.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] font-mono-tabular"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[#170000] dark:text-[#F7F2F2] pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => setVisible(e.target.checked)}
                  className="accent-[#AA0000] w-4 h-4"
                />
                <span>Visible in Public Carousel</span>
              </label>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 text-xs text-[#170000] dark:text-[#F7F2F2] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Testimonial'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl divide-y divide-[#690000]/10 dark:divide-white/10 shadow-sm">
        {testimonials.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
            No testimonials stored yet. Add your first client quote above.
          </div>
        ) : (
          testimonials.map((item) => (
            <div
              key={item.id}
              className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-mono-tabular text-[#AA0000] dark:text-[#E84848]">
                    #{String(item.sortOrder).padStart(2, '0')}
                  </span>
                  <span className="font-semibold text-[#170000] dark:text-[#F7F2F2]">
                    {item.authorName}
                  </span>
                  <span className="text-[#5E4A4A] dark:text-[#B8A6A6]">
                    {item.authorRole}
                    {item.company ? ` · ${item.company}` : ''}
                  </span>
                  <span
                    className={`font-mono-tabular uppercase tracking-wider text-[10px] ${
                      item.visible
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-[#7D6666] dark:text-[#B8A6A6]'
                    }`}
                  >
                    {item.visible ? 'Visible' : 'Hidden'}
                  </span>
                </div>

                <p className="text-sm text-[#3A2525] dark:text-[#D9CACA] leading-relaxed">
                  &ldquo;{item.quote}&rdquo;
                </p>

                {item.projectTitle && (
                  <p className="text-xs text-[#7D6666] dark:text-[#8E7A7A] font-mono-tabular">
                    {item.projectTitle}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleVisible(item)}
                  title={item.visible ? 'Hide from public homepage' : 'Show on public homepage'}
                  aria-label={item.visible ? 'Hide testimonial' : 'Show testimonial'}
                  className="p-2 rounded-lg text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-[#F7F2F2] hover:bg-[#690000]/8 dark:hover:bg-white/5 cursor-pointer"
                >
                  {item.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  aria-label={`Edit testimonial from ${item.authorName}`}
                  className="p-2 rounded-lg text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#170000] dark:hover:text-[#F7F2F2] hover:bg-[#690000]/8 dark:hover:bg-white/5 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>

                {confirmDeleteId === item.id ? (
                  <div className="flex items-center gap-1.5 ml-1">
                    <button
                      type="button"
                      onClick={async () => {
                        setErrorMsg(null);
                        try {
                          await deleteTestimonial(item.id);
                          setConfirmDeleteId(null);
                        } catch (err) {
                          setErrorMsg(
                            err instanceof Error ? err.message : 'Unable to delete testimonial.'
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
                    onClick={() => setConfirmDeleteId(item.id)}
                    aria-label={`Delete testimonial from ${item.authorName}`}
                    className="p-2 rounded-lg text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#AA0000] hover:bg-[#690000]/8 dark:hover:bg-white/5 cursor-pointer"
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
