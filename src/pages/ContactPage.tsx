import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Mail,
  MessageSquare,
} from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { SeoHead } from '../components/SeoHead';
import { usePortfolio } from '../context/PortfolioContext';
import {
  EnquiryFieldName,
  EnquiryFormValues,
  enquirySchema,
} from '../lib/enquirySchema';
import { sanitizeHref } from '../lib/urlSafety';

const BUDGET_OPTIONS = [
  'Under $2,500',
  '$2,500 – $5,000',
  '$5,000 – $10,000',
  '$10,000 – $25,000',
  '$25,000+',
];

type FieldErrors = Partial<Record<EnquiryFieldName, string>>;
type TouchedFields = Partial<Record<EnquiryFieldName, boolean>>;

function validateValues(values: EnquiryFormValues): FieldErrors {
  const result = enquirySchema.safeParse(values);
  if (result.success) return {};
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as EnquiryFieldName | undefined;
    if (key && !errors[key]) {
      errors[key] = issue.message;
    }
  }
  return errors;
}

export const ContactPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { contactContent, visibleServices, submitEnquiry } = usePortfolio();

  const initialService = searchParams.get('service') ?? '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [projectType, setProjectType] = useState(
    initialService || visibleServices[0]?.title || 'Brand Identity Design'
  );
  const [budgetRange, setBudgetRange] = useState(BUDGET_OPTIONS[1]);
  const [description, setDescription] = useState('');

  const [touched, setTouched] = useState<TouchedFields>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const availableServiceTitles = useMemo(
    () => visibleServices.map((s) => s.title),
    [visibleServices]
  );

  useEffect(() => {
    if (initialService) {
      setProjectType(initialService);
      return;
    }
    if (
      availableServiceTitles.length > 0 &&
      projectType !== 'Custom / Multi-Disciplinary' &&
      !availableServiceTitles.includes(projectType)
    ) {
      setProjectType(availableServiceTitles[0]);
    }
  }, [initialService, availableServiceTitles, projectType]);

  const hasMatchingServiceOption =
    projectType === 'Custom / Multi-Disciplinary' ||
    availableServiceTitles.includes(projectType);

  const formValues: EnquiryFormValues = useMemo(
    () => ({ name, email, projectType, budgetRange, description }),
    [name, email, projectType, budgetRange, description]
  );

  const allErrors = useMemo(() => validateValues(formValues), [formValues]);

  const markTouched = (field: EnquiryFieldName) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const getFieldError = (field: EnquiryFieldName): string | undefined => {
    if (!touched[field] && !submitAttempted) return undefined;
    return allErrors[field];
  };

  const isFieldValid = (field: EnquiryFieldName): boolean => {
    return Boolean(touched[field] && !allErrors[field]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitAttempted(true);
    setTouched({
      name: true,
      email: true,
      projectType: true,
      budgetRange: true,
      description: true,
    });

    const parsed = enquirySchema.safeParse(formValues);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Please review the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      await submitEnquiry(parsed.data);
      setSubmitted(true);
      setName('');
      setEmail('');
      setDescription('');
      setTouched({});
      setSubmitAttempted(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : 'Could not send your enquiry right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappDigits = (contactContent.whatsapp ?? '').replace(/[^0-9]/g, '');
  const whatsappHref = whatsappDigits.length >= 7 ? `https://wa.me/${whatsappDigits}` : '';

  const channels = [
    contactContent.email
      ? {
          label: 'Email',
          value: contactContent.email,
          href: sanitizeHref(`mailto:${contactContent.email}`, { allowMailto: true }),
        }
      : null,
    contactContent.whatsapp
      ? {
          label: 'WhatsApp',
          value: contactContent.whatsapp,
          href: sanitizeHref(whatsappHref),
        }
      : null,
    contactContent.linkedin
      ? { label: 'LinkedIn', value: 'View Profile', href: sanitizeHref(contactContent.linkedin) }
      : null,
    contactContent.behance
      ? { label: 'Behance', value: 'View Portfolio', href: sanitizeHref(contactContent.behance) }
      : null,
    contactContent.instagram
      ? { label: 'Instagram', value: 'Follow Studio', href: sanitizeHref(contactContent.instagram) }
      : null,
    ...(contactContent.otherLinks ?? []).map((l) => ({
      label: l.label,
      value: l.url.replace(/^https?:\/\//, ''),
      href: sanitizeHref(l.url),
    })),
  ].filter((item): item is { label: string; value: string; href: string } =>
    Boolean(item && item.href)
  );

  const nameError = getFieldError('name');
  const emailError = getFieldError('email');
  const typeError = getFieldError('projectType');
  const budgetError = getFieldError('budgetRange');
  const descError = getFieldError('description');

  return (
    <main className="max-w-7xl mx-auto px-6 py-16 sm:py-24">
      <SeoHead
        pageKey="contact"
        title="Contact"
        description="Start a new brand identity, graphic design, or digital product enquiry."
      />

      <Breadcrumbs
        items={[{ label: 'Home', to: '/' }, { label: 'Contact' }]}
        className="mb-6"
      />

      <header className="max-w-3xl space-y-4 mb-14">
        <p className="text-xs font-mono-tabular tracking-widest uppercase text-[#AA0000] dark:text-[#E84848]">
          04 &middot; New Commissions
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#170000] dark:text-[#F7F2F2]">
          Let&apos;s work together.
        </h1>
        <p className="text-base text-[#4D2D2D] dark:text-[#C5AAAA] leading-relaxed">
          Share your timeline, goals, and scope below or connect directly through any of the channels listed.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Direct Channels */}
        <aside className="lg:col-span-5 space-y-6 bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-[#AA0000]/25 rounded-2xl p-7 sm:p-8 shadow-sm dark:shadow-none">
          <div className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-[#AA0000] dark:text-[#E84848]" />
            <h2 className="font-display text-xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
              Direct Channels
            </h2>
          </div>

          {channels.length > 0 ? (
            <div className="divide-y divide-[#690000]/12 dark:divide-[#AA0000]/20">
              {channels.map((ch, idx) => (
                <a
                  key={`${ch.label}-${idx}`}
                  href={ch.href}
                  target={ch.href.startsWith('http') ? '_blank' : undefined}
                  rel={ch.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="group py-4 flex items-center justify-between gap-4 hover:text-[#690000] dark:hover:text-white transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#6E4A4A] dark:text-[#B09494]">{ch.label}</p>
                    <p className="text-sm font-medium text-[#170000] dark:text-[#F7F2F2] truncate">
                      {ch.value}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#6E4A4A] dark:text-[#B09494] group-hover:text-[#AA0000] dark:group-hover:text-[#E84848] shrink-0 transition-colors" />
                </a>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#4D2D2D] dark:text-[#C5AAAA] leading-relaxed">
              Have a project in mind? We&apos;d love to hear from you. Submit your project brief through the enquiry form, and let&apos;s discuss how we can bring your ideas to life.
            </p>
          )}
        </aside>

        {/* Project Enquiry Form */}
        <section className="lg:col-span-7 bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-[#AA0000]/25 rounded-2xl p-7 sm:p-10 shadow-sm dark:shadow-none">
          {submitted ? (
            <div className="py-12 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#AA0000] dark:text-[#E84848] mx-auto" />
              <h2 className="font-display text-2xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
                Enquiry received
              </h2>
              <p className="text-sm text-[#4D2D2D] dark:text-[#C5AAAA] max-w-md mx-auto leading-relaxed">
                Thank you for reaching out. Your project brief has been received and will be reviewed shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-5 py-2.5 bg-[#F3EAEA] dark:bg-[#240202] hover:bg-[#690000] hover:text-white text-sm font-medium text-[#170000] dark:text-[#F7F2F2] rounded-lg transition-colors cursor-pointer"
              >
                Send another enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              <div className="flex items-center gap-3 mb-2">
                <MessageSquare className="w-5 h-5 text-[#AA0000] dark:text-[#E84848]" />
                <h2 className="font-display text-xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
                  Start a Project &middot; Enquiry Form
                </h2>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-[#AA0000]/12 dark:bg-[#690000]/30 border border-[#AA0000]/45 text-sm text-[#170000] dark:text-[#F7F2F2] flex items-center gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-[#AA0000] dark:text-[#E84848] shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="enq-name"
                      className="block text-xs font-medium text-[#4D2D2D] dark:text-[#C5AAAA]"
                    >
                      Your Name *
                    </label>
                    {isFieldValid('name') && (
                      <Check
                        className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <input
                    id="enq-name"
                    type="text"
                    required
                    maxLength={120}
                    value={name}
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={nameError ? 'enq-name-err' : undefined}
                    onBlur={() => markTouched('name')}
                    onChange={(e) => {
                      markTouched('name');
                      setName(e.target.value);
                    }}
                    placeholder="Alex Mercer"
                    className={`w-full px-4 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] placeholder:text-[#6E4A4A]/65 dark:placeholder:text-[#B09494]/65 focus:outline-none transition-colors ${
                      nameError
                        ? 'border-[#AA0000] focus:border-[#AA0000]'
                        : isFieldValid('name')
                        ? 'border-emerald-600/50 dark:border-emerald-500/45 focus:border-emerald-500'
                        : 'border-[#690000]/20 dark:border-[#AA0000]/30 focus:border-[#AA0000]'
                    }`}
                  />
                  {nameError && (
                    <p
                      id="enq-name-err"
                      className="mt-1.5 text-xs text-[#AA0000] dark:text-[#E84848] flex items-center gap-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{nameError}</span>
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="enq-email"
                      className="block text-xs font-medium text-[#4D2D2D] dark:text-[#C5AAAA]"
                    >
                      Email Address *
                    </label>
                    {isFieldValid('email') && (
                      <Check
                        className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <input
                    id="enq-email"
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    aria-invalid={Boolean(emailError)}
                    aria-describedby={emailError ? 'enq-email-err' : undefined}
                    onBlur={() => markTouched('email')}
                    onChange={(e) => {
                      markTouched('email');
                      setEmail(e.target.value);
                    }}
                    placeholder="alex@company.com"
                    className={`w-full px-4 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] placeholder:text-[#6E4A4A]/65 dark:placeholder:text-[#B09494]/65 focus:outline-none transition-colors ${
                      emailError
                        ? 'border-[#AA0000] focus:border-[#AA0000]'
                        : isFieldValid('email')
                        ? 'border-emerald-600/50 dark:border-emerald-500/45 focus:border-emerald-500'
                        : 'border-[#690000]/20 dark:border-[#AA0000]/30 focus:border-[#AA0000]'
                    }`}
                  />
                  {emailError && (
                    <p
                      id="enq-email-err"
                      className="mt-1.5 text-xs text-[#AA0000] dark:text-[#E84848] flex items-center gap-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{emailError}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="enq-type"
                    className="block text-xs font-medium text-[#4D2D2D] dark:text-[#C5AAAA] mb-2"
                  >
                    Project Type *
                  </label>
                  <select
                    id="enq-type"
                    value={projectType}
                    aria-invalid={Boolean(typeError)}
                    aria-describedby={typeError ? 'enq-type-err' : undefined}
                    onBlur={() => markTouched('projectType')}
                    onChange={(e) => {
                      markTouched('projectType');
                      setProjectType(e.target.value);
                    }}
                    className="w-full px-4 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-[#AA0000]/30 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
                  >
                    {!hasMatchingServiceOption && projectType && (
                      <option value={projectType}>{projectType}</option>
                    )}
                    {visibleServices.map((s) => (
                      <option key={s.id} value={s.title}>
                        {s.title}
                      </option>
                    ))}
                    <option value="Custom / Multi-Disciplinary">Custom / Multi-Disciplinary</option>
                  </select>
                  {typeError && (
                    <p
                      id="enq-type-err"
                      className="mt-1.5 text-xs text-[#AA0000] dark:text-[#E84848] flex items-center gap-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{typeError}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="enq-budget"
                    className="block text-xs font-medium text-[#4D2D2D] dark:text-[#C5AAAA] mb-2"
                  >
                    Estimated Budget Range *
                  </label>
                  <select
                    id="enq-budget"
                    value={budgetRange}
                    aria-invalid={Boolean(budgetError)}
                    aria-describedby={budgetError ? 'enq-budget-err' : undefined}
                    onBlur={() => markTouched('budgetRange')}
                    onChange={(e) => {
                      markTouched('budgetRange');
                      setBudgetRange(e.target.value);
                    }}
                    className="w-full px-4 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-[#AA0000]/30 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
                  >
                    {BUDGET_OPTIONS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                  {budgetError && (
                    <p
                      id="enq-budget-err"
                      className="mt-1.5 text-xs text-[#AA0000] dark:text-[#E84848] flex items-center gap-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{budgetError}</span>
                    </p>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="enq-desc"
                    className="block text-xs font-medium text-[#4D2D2D] dark:text-[#C5AAAA]"
                  >
                    Project Description &amp; Timeline *
                  </label>
                  <span
                    className={`font-mono-tabular text-[11px] ${
                      descError
                        ? 'text-[#AA0000] dark:text-[#E84848]'
                        : 'text-[#6E4A4A] dark:text-[#B09494]'
                    }`}
                  >
                    {description.trim().length < 10
                      ? `${Math.max(0, 10 - description.trim().length)} more characters minimum · `
                      : ''}
                    {description.length} / 3000
                  </span>
                </div>
                <textarea
                  id="enq-desc"
                  rows={5}
                  required
                  maxLength={3000}
                  value={description}
                  aria-invalid={Boolean(descError)}
                  aria-describedby={descError ? 'enq-desc-err' : undefined}
                  onBlur={() => markTouched('description')}
                  onChange={(e) => {
                    markTouched('description');
                    setDescription(e.target.value);
                  }}
                  placeholder="Tell us about your brand, required deliverables, and target launch window..."
                  className={`w-full px-4 py-3 bg-[#FAF6F6] dark:bg-[#100000] border rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] placeholder:text-[#6E4A4A]/65 dark:placeholder:text-[#B09494]/65 focus:outline-none transition-colors ${
                    descError
                      ? 'border-[#AA0000] focus:border-[#AA0000]'
                      : isFieldValid('description')
                      ? 'border-emerald-600/50 dark:border-emerald-500/45 focus:border-emerald-500'
                      : 'border-[#690000]/20 dark:border-[#AA0000]/30 focus:border-[#AA0000]'
                  }`}
                />
                {descError && (
                  <p
                    id="enq-desc-err"
                    className="mt-1.5 text-xs text-[#AA0000] dark:text-[#E84848] flex items-center gap-1.5"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{descError}</span>
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-6 py-3 bg-[#690000] hover:bg-[#AA0000] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {submitting ? 'Submitting Enquiry...' : 'Submit Project Enquiry'}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
};
