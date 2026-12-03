import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ExternalLink,
  KeyRound,
  LifeBuoy,
  Mail,
  MailPlus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { ADMIN_EMAIL } from '../../firebase';

export const AdminBackupAccess: React.FC = () => {
  const {
    isOwner,
    isAdmin,
    primaryDelisted,
    ownerConfig,
    backupAdmins,
    addBackupAdminEmail,
    removeBackupAdminEmail,
    delistPrimaryOwner,
    relistPrimaryOwner,
    requestCodeRecovery,
  } = usePortfolio();

  const [emailInput, setEmailInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [addedToast, setAddedToast] = useState<string | null>(null);
  const [removingEmail, setRemovingEmail] = useState<string | null>(null);

  // Delist / Re-list state
  const [showDelistPanel, setShowDelistPanel] = useState(false);
  const [securityCodeInput, setSecurityCodeInput] = useState('');
  const [processingOwnerState, setProcessingOwnerState] = useState(false);
  const [ownerActionMsg, setOwnerActionMsg] = useState<string | null>(null);
  const [ownerActionErr, setOwnerActionErr] = useState<string | null>(null);

  // Code Recovery state
  const [showRecoveryPanel, setShowRecoveryPanel] = useState(false);
  const [recoveryTarget, setRecoveryTarget] = useState(ADMIN_EMAIL.toLowerCase());
  const [recoveringCode, setRecoveringCode] = useState(false);
  const [recoveryReceipt, setRecoveryReceipt] = useState<{
    targetEmail: string;
    code: string;
  } | null>(null);

  useEffect(() => {
    const validTargets = [
      ADMIN_EMAIL.toLowerCase(),
      ...backupAdmins.map((b) => b.email.toLowerCase()),
    ];
    if (!validTargets.includes(recoveryTarget)) {
      setRecoveryTarget(ADMIN_EMAIL.toLowerCase());
    }
  }, [backupAdmins, recoveryTarget]);

  const canManage = isOwner || (primaryDelisted && isAdmin);

  if (!canManage) {
    return (
      <section className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl p-6 space-y-2 shadow-sm">
        <div className="flex items-center gap-2 text-[#AA0000] dark:text-[#E84848]">
          <ShieldCheck className="w-4 h-4" />
          <h2 className="font-display text-lg font-semibold text-[#170000] dark:text-[#F7F2F2]">
            Google Auth Backup Access
          </h2>
        </div>
        <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
          You are currently signed in via a backup administrator account while the primary privileged owner account ({ADMIN_EMAIL}) is active. Only the primary owner can add or revoke backup sign-in emails.
        </p>
      </section>
    );
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setAddedToast(null);
    setSubmitting(true);
    try {
      const normalized = emailInput.trim().toLowerCase();
      await addBackupAdminEmail(normalized, labelInput.trim());
      setEmailInput('');
      setLabelInput('');
      setAddedToast(`${normalized} authorized as a backup Google sign-in account.`);
      window.setTimeout(() => setAddedToast(null), 4000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to add backup email.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (email: string) => {
    setErrorMsg(null);
    setRemovingEmail(email);
    try {
      await removeBackupAdminEmail(email);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to remove backup email.');
    } finally {
      setRemovingEmail(null);
    }
  };

  const handleDelistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnerActionErr(null);
    setOwnerActionMsg(null);
    setProcessingOwnerState(true);
    try {
      await delistPrimaryOwner(securityCodeInput);
      setSecurityCodeInput('');
      setShowDelistPanel(false);
    } catch (err) {
      setOwnerActionErr(err instanceof Error ? err.message : 'Unable to delist primary email.');
    } finally {
      setProcessingOwnerState(false);
    }
  };

  const handleRelistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnerActionErr(null);
    setOwnerActionMsg(null);
    setProcessingOwnerState(true);
    try {
      await relistPrimaryOwner(securityCodeInput);
      setSecurityCodeInput('');
      setOwnerActionMsg(
        `Primary owner privileges restored for ${ADMIN_EMAIL}.`
      );
      window.setTimeout(() => setOwnerActionMsg(null), 5000);
    } catch (err) {
      setOwnerActionErr(err instanceof Error ? err.message : 'Unable to re-list primary email.');
    } finally {
      setProcessingOwnerState(false);
    }
  };

  const handleRecoverCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnerActionErr(null);
    setRecoveringCode(true);
    try {
      const receipt = await requestCodeRecovery(recoveryTarget);
      setRecoveryReceipt(receipt);
    } catch (err) {
      setOwnerActionErr(err instanceof Error ? err.message : 'Unable to prepare code recovery.');
    } finally {
      setRecoveringCode(false);
    }
  };

  const recoveryOptions = [
    {
      email: ADMIN_EMAIL.toLowerCase(),
      badge: 'Primary Email',
      note: 'Original Studio Owner Account',
    },
    ...backupAdmins.map((b) => ({
      email: b.email.toLowerCase(),
      badge: 'Backup Email',
      note: b.label || 'Authorized Backup Admin',
    })),
  ];

  const emailSubject = encodeURIComponent('Twinstamedia Studio CMS — Security Code Recovery');
  const emailBody = recoveryReceipt
    ? encodeURIComponent(
        `Your Twinstamedia Studio CMS owner verification code is: ${recoveryReceipt.code}\n\nUse this code in Studio Admin -> Google Auth & Backup to delist or re-list the primary privileged owner email.`
      )
    : '';

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
          Google Auth &amp; Backup Access
        </h2>
        <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6] mt-1">
          Privileged controls for {ADMIN_EMAIL}. Authorize backup Google sign-in accounts, delist or restore the primary owner email with your security code, or recover a forgotten code.
        </p>
      </div>

      {/* Primary Owner Status & Delist / Re-list Governance */}
      <section className="bg-white dark:bg-[#170000] border border-[#690000]/25 dark:border-[#AA0000]/40 rounded-2xl p-6 space-y-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                primaryDelisted
                  ? 'bg-[#AA0000]/12 border-[#AA0000]/40'
                  : 'bg-[#690000]/10 dark:bg-[#690000]/25 border-[#690000]/30 dark:border-[#AA0000]/40'
              }`}
            >
              {primaryDelisted ? (
                <ShieldAlert className="w-5 h-5 text-[#AA0000] dark:text-[#E84848]" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-[#AA0000] dark:text-[#E84848]" />
              )}
            </div>
            <div>
              <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
                Primary Privileged Owner
              </p>
              <p className="font-mono-tabular text-sm sm:text-base font-medium text-[#170000] dark:text-[#F7F2F2] mt-0.5">
                {ADMIN_EMAIL}
              </p>
              <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-1">
                {primaryDelisted
                  ? 'Currently delisted. Access is restricted to authorized backup administrator Google accounts until re-listed with the security code.'
                  : 'Active root Google Auth access with permission to manage backup sign-in accounts and site settings.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
            <span
              className={`text-xs font-mono-tabular px-3 py-1.5 rounded-lg border whitespace-nowrap ${
                primaryDelisted
                  ? 'bg-[#AA0000]/12 border-[#AA0000]/40 text-[#AA0000] dark:text-[#F7F2F2]'
                  : 'bg-[#FAF6F6] dark:bg-[#100000] border-[#690000]/20 dark:border-white/15 text-[#170000] dark:text-[#F7F2F2]'
              }`}
            >
              {primaryDelisted ? 'Delisted' : 'Owner Active'}
            </span>

            {!primaryDelisted && (
              <button
                type="button"
                onClick={() => {
                  setShowDelistPanel((v) => !v);
                  setOwnerActionErr(null);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-[#690000]/10 hover:bg-[#690000] text-xs font-semibold text-[#690000] dark:text-[#F7F2F2] hover:text-white border border-[#690000]/25 transition-colors cursor-pointer whitespace-nowrap"
              >
                {showDelistPanel ? 'Cancel Delist' : 'Delist Primary Email'}
              </button>
            )}
          </div>
        </div>

        {ownerActionErr && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-[#AA0000]/12 border border-[#AA0000]/40 text-xs text-[#170000] dark:text-[#F7F2F2]"
          >
            {ownerActionErr}
          </div>
        )}

        {ownerActionMsg && (
          <div
            role="status"
            className="p-3.5 rounded-lg bg-emerald-500/12 border border-emerald-500/35 text-xs text-[#170000] dark:text-[#F7F2F2] flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{ownerActionMsg}</span>
          </div>
        )}

        {/* Delist Confirmation Form (Requires Owner Security Code + >= 1 Backup Email) */}
        {!primaryDelisted && showDelistPanel && (
          <form
            onSubmit={handleDelistSubmit}
            className="pt-4 border-t border-[#690000]/15 dark:border-white/10 space-y-4"
          >
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FAF6F6] dark:bg-[#100000] border border-[#AA0000]/30 text-xs text-[#5E4A4A] dark:text-[#D9CACA] leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-[#AA0000] dark:text-[#E84848] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#170000] dark:text-[#F7F2F2]">
                  Security Verification Required to Delist {ADMIN_EMAIL}
                </p>
                <p className="mt-1">
                  Delisting revokes primary owner sign-in access for {ADMIN_EMAIL}. You must have at least one authorized backup email below so you can still sign into Studio CMS and re-list the primary email later.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="sm:w-64">
                <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
                  {ownerConfig?.codeHash
                    ? 'Enter Owner Security Code *'
                    : 'Create Owner Security Code (6+ chars) *'}
                </label>
                <input
                  type="password"
                  minLength={6}
                  maxLength={12}
                  required
                  value={securityCodeInput}
                  onChange={(e) => setSecurityCodeInput(e.target.value)}
                  placeholder={ownerConfig?.codeHash ? 'Enter code' : 'Choose a 6–12 char code'}
                  className="w-full px-3.5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm font-mono-tabular tracking-widest text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
                />
              </div>

              <button
                type="submit"
                disabled={processingOwnerState || securityCodeInput.trim().length < 6}
                className="px-5 py-2.5 bg-[#690000] hover:bg-[#AA0000] disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {processingOwnerState ? 'Delisting...' : 'Confirm Delist Primary Email'}
              </button>

              {ownerConfig?.codeHash && (
                <button
                  type="button"
                  onClick={() => {
                    setShowRecoveryPanel(true);
                    setRecoveryReceipt(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-[#AA0000] dark:text-[#E84848] hover:underline cursor-pointer"
                >
                  <LifeBuoy className="w-3.5 h-3.5" />
                  <span>Forgot Code? Recover</span>
                </button>
              )}
            </div>
          </form>
        )}

        {/* Re-list Form (Shown when Primary Owner is currently Delisted) */}
        {primaryDelisted && (
          <form
            onSubmit={handleRelistSubmit}
            className="pt-4 border-t border-[#690000]/15 dark:border-white/10 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="sm:w-64">
                <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
                  Security Code to Re-list Primary Email *
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={12}
                  required
                  value={securityCodeInput}
                  onChange={(e) => setSecurityCodeInput(e.target.value)}
                  placeholder="Enter security code"
                  className="w-full px-3.5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm font-mono-tabular tracking-widest text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
                />
              </div>

              <button
                type="submit"
                disabled={processingOwnerState || !securityCodeInput.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#690000] hover:bg-[#AA0000] disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{processingOwnerState ? 'Restoring...' : 'Re-list Primary Email'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowRecoveryPanel(true);
                  setRecoveryReceipt(null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-[#AA0000] dark:text-[#E84848] hover:underline cursor-pointer"
              >
                <LifeBuoy className="w-3.5 h-3.5" />
                <span>Forgot Code? Recover</span>
              </button>
            </div>
          </form>
        )}

        {/* Standalone Toggle for Code Recovery */}
        {!showDelistPanel && !primaryDelisted && (
          <div className="pt-3 border-t border-[#690000]/10 dark:border-white/8 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
              Delisting requires your owner security code.
            </p>
            <button
              type="button"
              onClick={() => setShowRecoveryPanel((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#AA0000] dark:text-[#E84848] hover:underline cursor-pointer"
            >
              <LifeBuoy className="w-3.5 h-3.5" />
              <span>{showRecoveryPanel ? 'Hide Code Recovery' : 'Forgot Security Code? Recover'}</span>
            </button>
          </div>
        )}

        {/* Security Code Recovery Panel */}
        {showRecoveryPanel && (
          <div className="p-5 rounded-xl bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/12 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <LifeBuoy className="w-4 h-4 text-[#AA0000] dark:text-[#E84848] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-base font-semibold text-[#170000] dark:text-[#F7F2F2]">
                    Recover Owner Security Code
                  </h3>
                  <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-0.5">
                    Select whether to send the recovery code to the primary email or any configured backup email below.
                  </p>
                </div>
              </div>
              {ownerConfig?.lastRecoveryTarget && (
                <span className="text-[11px] font-mono-tabular text-[#5E4A4A] dark:text-[#B8A6A6]">
                  Last sent to {ownerConfig.lastRecoveryTarget}
                </span>
              )}
            </div>

            <form onSubmit={handleRecoverCode} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {recoveryOptions.map((opt) => {
                  const selected = recoveryTarget === opt.email;
                  return (
                    <label
                      key={opt.email}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-white dark:bg-[#170000] border-[#AA0000] shadow-xs'
                          : 'bg-white/60 dark:bg-[#170000]/50 border-[#690000]/15 dark:border-white/10 hover:border-[#AA0000]/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="recoveryTarget"
                        value={opt.email}
                        checked={selected}
                        onChange={() => setRecoveryTarget(opt.email)}
                        className="mt-1 accent-[#AA0000]"
                      />
                      <div className="min-w-0">
                        <span className="inline-block text-[10px] font-mono-tabular uppercase tracking-wider text-[#AA0000] dark:text-[#E84848]">
                          {opt.badge}
                        </span>
                        <p className="text-xs font-mono-tabular font-medium text-[#170000] dark:text-[#F7F2F2] truncate">
                          {opt.email}
                        </p>
                        <p className="text-[11px] text-[#5E4A4A] dark:text-[#B8A6A6] truncate">
                          {opt.note}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={recoveringCode}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#690000] hover:bg-[#AA0000] disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>
                    {recoveringCode
                      ? 'Preparing Recovery...'
                      : `Send Recovery Code to ${recoveryTarget}`}
                  </span>
                </button>
              </div>
            </form>

            {recoveryReceipt && (
              <div className="p-4 rounded-xl bg-white dark:bg-[#170000] border border-[#AA0000]/40 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#170000] dark:text-[#F7F2F2]">
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                      Recovery authorized &amp; logged for{' '}
                      <strong className="font-mono-tabular">{recoveryReceipt.targetEmail}</strong>
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 text-xs font-mono-tabular text-[#170000] dark:text-[#F7F2F2]">
                    Code: <strong className="text-[#AA0000] dark:text-[#E84848] tracking-widest">{recoveryReceipt.code}</strong>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={`mailto:${encodeURIComponent(recoveryReceipt.targetEmail)}?subject=${emailSubject}&body=${emailBody}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#690000] hover:bg-[#AA0000] text-white text-xs font-semibold transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Send via Email App</span>
                  </a>
                  <a
                    href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                      recoveryReceipt.targetEmail
                    )}&su=${emailSubject}&body=${emailBody}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FAF6F6] dark:bg-[#100000] hover:bg-[#690000]/10 border border-[#690000]/20 dark:border-white/15 text-xs font-medium text-[#170000] dark:text-[#F7F2F2] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Gmail Draft</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Add Backup Email Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl p-6 space-y-5 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <MailPlus className="w-4 h-4 text-[#AA0000] dark:text-[#E84848]" />
          <h3 className="font-display text-lg font-semibold text-[#170000] dark:text-[#F7F2F2]">
            Add Backup Sign-In Email
          </h3>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-[#AA0000]/12 border border-[#AA0000]/40 text-xs text-[#170000] dark:text-[#F7F2F2]"
          >
            {errorMsg}
          </div>
        )}

        {addedToast && (
          <div
            role="status"
            className="p-3.5 rounded-lg bg-emerald-500/12 border border-emerald-500/35 text-xs text-[#170000] dark:text-[#F7F2F2] flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{addedToast}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
          <div className="sm:col-span-6">
            <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
              Backup Google Email Address *
            </label>
            <input
              type="email"
              required
              maxLength={160}
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="backup.email@gmail.com"
              className="w-full px-3.5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mb-1.5">
              Optional Label / Note
            </label>
            <input
              type="text"
              maxLength={80}
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              placeholder="e.g. Personal Backup, Studio Assistant"
              className="w-full px-3.5 py-2.5 bg-[#FAF6F6] dark:bg-[#100000] border border-[#690000]/20 dark:border-white/15 rounded-lg text-sm text-[#170000] dark:text-[#F7F2F2] focus:outline-none focus:border-[#AA0000]"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={submitting || !emailInput.trim()}
              className="w-full py-2.5 px-4 bg-[#690000] hover:bg-[#AA0000] disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {submitting ? 'Adding...' : 'Add Email'}
            </button>
          </div>
        </div>

        <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6]">
          Any verified Google account matching an email below can click &ldquo;Sign In with Google&rdquo; on the Studio Admin portal to access the CMS.
        </p>
      </form>

      {/* Authorized Backup Emails List */}
      <section className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-white/10 rounded-2xl p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display text-lg font-semibold text-[#170000] dark:text-[#F7F2F2] inline-flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#AA0000] dark:text-[#E84848]" />
            <span>Authorized Backup Emails ({backupAdmins.length})</span>
          </h3>
        </div>

        {backupAdmins.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-[#690000]/20 dark:border-white/15 rounded-xl">
            <p className="text-sm text-[#5E4A4A] dark:text-[#B8A6A6]">
              No backup sign-in emails configured yet.
            </p>
            <p className="text-xs text-[#7D6666] dark:text-[#8E7A7A] mt-1">
              Add a secondary Google email address above so you always have a verified backup way into Studio CMS.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#690000]/10 dark:divide-white/10 border-y border-[#690000]/10 dark:border-white/10">
            {backupAdmins.map((item) => (
              <div
                key={item.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-mono-tabular text-sm font-medium text-[#170000] dark:text-[#F7F2F2] truncate">
                    {item.email}
                  </p>
                  <p className="text-xs text-[#5E4A4A] dark:text-[#B8A6A6] mt-0.5">
                    {item.label ? `${item.label} · ` : ''}Authorized by {item.addedBy}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={removingEmail === item.email}
                  onClick={() => handleRemove(item.email)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FAF6F6] dark:bg-[#100000] hover:bg-[#AA0000]/10 border border-[#690000]/20 dark:border-white/15 hover:border-[#AA0000]/50 text-xs font-medium text-[#5E4A4A] dark:text-[#B8A6A6] hover:text-[#AA0000] dark:hover:text-[#E84848] transition-colors cursor-pointer self-start sm:self-center shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{removingEmail === item.email ? 'Removing...' : 'Revoke Access'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
