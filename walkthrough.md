# Security Summary

This document summarizes the security hardening, credential isolation, and verification checks applied to the Twinstamedia portfolio application (`Temple Sylvester · Twinstamedia`).

## 1. GitHub Secret Protection & Credential Isolation
- **Local Config Gitignored:** Added `firebase-applet-config.json`, `*.local`, and stale draft rules (`DRAFT_firestore.rules`) to `.gitignore`, and removed `DRAFT_firestore.rules` from the repository so Firebase credentials are never committed or pushed to GitHub.
- **Zero Hardcoded Keys in Tracked Files:** Removed all third-party variable placeholders from `.env.example`, added `firebase-applet-config.example.json` with empty strings, and updated `src/firebase.ts` to load the gitignored local `firebase-applet-config.json` via `import.meta.glob` (with optional `VITE_FIREBASE_*` fallback).

## 2. Owner Security Code Hashing & Access Control
- **Removed Plaintext Secret Literal:** Replaced the plaintext owner security code in `src/context/PortfolioContext.tsx` and `src/components/admin/AdminBackupAccess.tsx` with SHA-256 digest verification via the browser Web Crypto API (`crypto.subtle.digest`) and Firestore `accessConfig/primaryOwner.codeHash`.
- **Cryptographic Recovery Generation:** `requestCodeRecovery` generates a cryptographically random 6-digit recovery code using `crypto.getRandomValues`, computes its SHA-256 hash, and persists `codeHash` to Firestore (`accessConfig/primaryOwner`) with strict 64-character lowercase hex validation enforced in `firestore.rules`.
- **Firestore Security Rules:** Verified `firestore.rules` with ESLint (`0` errors) and deployed rules to the active Firestore database.

## 3. URL Safety, SVG Upload Blocking & Browser Headers
- **Protocol Sanitization:** `src/lib/urlSafety.ts` (`sanitizeHref`, `sanitizeImageUrl`) rejects `javascript:`, `data:`, `vbscript:`, and malformed schemes across saved records, social channels, portfolio links, and image previews.
- **Stored XSS Prevention on Media Uploads:** Removed `image/svg+xml` from `src/lib/storageUpload.ts`, `storage.rules`, and all admin media file pickers so only safe raster image formats (`jpeg`, `png`, `webp`, `gif`, `avif`) can be uploaded.
- **Document & Link Hardening:** Added `X-Content-Type-Options: nosniff` and `referrer: strict-origin-when-cross-origin` meta policies in `index.html`, and upgraded external `target="_blank"` anchors across public and admin views to `rel="noopener noreferrer"`.

## PoC Verification

1. **Secret & Literal Scan:**
   - Command: `grep -rnE "AIza|2687|OWNER_SECURITY_CODE|sk_live|PRIVATE KEY" . --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.git --exclude-dir=public --exclude-dir=src/assets --exclude=bun.lock`
   - Result: Zero API keys (`AIza...`) or literal security codes appear in any tracked source file. The only `AIza` string on disk is in the gitignored `firebase-applet-config.json`.
2. **Firestore Rules Lint & Deployment:**
   - Command: `npx eslint firestore.rules`
   - Result: Exited with code `0` (zero errors or warnings), and rules were deployed via `DeployRules`.
3. **Type Checking & Production Build:**
   - Verified `tsc --noEmit` (`lint_applet`) and Vite production compilation (`compile_applet`) pass with zero errors.
4. **Input & URL Sanitization Check:**
   - Confirmed `sanitizeHref('javascript:alert(1)')` returns `''`, `sanitizeImageUrl('data:image/svg+xml,...')` returns `''`, and SVG MIME types are rejected client-side (`storageUpload.ts`) and server-side (`storage.rules`).
5. **Dependency Audit Check:**
   - Command: `bun audit`
   - Result: Reported only 2 advisories inside transitive `@grpc/grpc-js@1.9.16` pulled in via `firebase > @firebase/firestore-compat` (Node gRPC transport not bundled or executed in the browser SPA).
