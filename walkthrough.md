# Security Summary

**Reviewed Files**: 34
**Issues Resolved**: 8

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Browser-Only Media Upload Authorization | `api/cloudinary-sign.ts`, `src/lib/storageUpload.ts`, `vercel.json` | 198–349 | Cloudinary uploads could run directly from the browser using an unsigned preset (`VITE_CLOUDINARY_UPLOAD_PRESET`) without verifying the signed-in admin on a server. | High | Fixed | Added `/api/cloudinary-sign` to verify the Firebase ID token and server-side admin role (`primaryOwner`, `backupAdmins`, `admins`) before signing uploads with `CLOUDINARY_API_SECRET` (`401`/`403` blocks fallback). *Needs Follow-Up*: Add `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `FIREBASE_API_KEY`, `FIREBASE_PROJECT_ID`, and `FIREBASE_DATABASE_ID` in Vercel and remove the unsigned preset once ready. |
| Server-Side Upload & Text Script Validation | `api/cloudinary-sign.ts`, `firestore.rules`, `src/lib/urlSafety.ts`, `src/lib/enquirySchema.ts` | 294–335, 17–28, 67–82 | Text inputs and `/api/cloudinary-sign` upload metadata relied primarily on client-side checks without server-side MIME/byte/format enforcement or script-tag filtering in database rules. | High | Fixed | Enforced strict `folder`, `mimeType` (`jpeg`/`png`/`webp`/`gif`/`avif`), `sizeBytes` (`<= 10 MB`), and signed `allowed_formats` in `/api/cloudinary-sign`; added `hasNoScript()` and `isSafeUrl()` enforcement across all collections in `firestore.rules` and `enquirySchema.ts`. *Needs Follow-Up*: Publish updated `firestore.rules` in Firebase Console. |
| Known Dependency Vulnerabilities | `package.json` | 23–40 | `eslint` and transitive dev packages (`cross-spawn`, `@grpc/grpc-js`, `websocket-driver`) carried 6 known security advisories. | High | Fixed | Upgraded `eslint` to `^10.16.0` and added `"overrides"` for `@grpc/grpc-js`, `cross-spawn`, and `websocket-driver`. Verified `0` vulnerabilities across 488 packages. |
| Production Logs, Error Details & Missing Security Headers/CORS | `vercel.json`, `api/cloudinary-sign.ts`, `src/components/ErrorBoundary.tsx`, `src/lib/firestoreError.ts`, `src/firebase.ts`, `src/context/PortfolioContext.tsx` | 3–23, 26–76, 22–59 | Security response headers and strict origin checks were missing, and raw error/diagnostic logs were not consistently gated or stripped in production. | Medium | Fixed | Added strict security headers (`nosniff`, `Referrer-Policy`, `Permissions-Policy`, `HSTS`, `Cross-Origin-Opener-Policy`, `no-store` for `/api/*`) in `vercel.json`, added strict same-origin/`ALLOWED_ORIGIN` CORS checks in `/api/cloudinary-sign`, and gated/stripped all diagnostic logs so no passwords, tokens, emails, or stack traces leak in production. |
| Overly Broad Owner Config Read Rule | `firestore.rules` | 460–465 | Secondary accounts in `/admins/{uid}` (`isAdmin()`) could read `accessConfig/primaryOwner`, exposing `codeHash` and recovery metadata. | Medium | Fixed | Restricted `allow get` on `accessConfig/primaryOwner` to `canManageAccess()` (or the primary owner checking delist status). |
| Hardcoded Default Security Code Hash | `src/context/PortfolioContext.tsx`, `src/components/admin/AdminBackupAccess.tsx` | 61–64 | A static fallback `DEFAULT_OWNER_CODE_HASH` was embedded in client JavaScript. | Medium | Fixed | Removed the hardcoded hash and updated delist setup so the primary owner chooses their own 6–12 character security code on first use. |
| Legacy Firebase Storage Write Rules | `storage.rules` | 1–13 | Legacy storage rules permitted writes via case-sensitive email equality without respecting delist status after moving uploads to Cloudinary. | Medium | Fixed | Locked `storage.rules` so all writes and deletes return `false` (`allow read: if true` only for legacy assets). |
| Error Metadata Exposure & Missing Client Mutation Guards | `src/lib/firestoreError.ts`, `src/context/PortfolioContext.tsx` | 10–32 | Failed writes serialized `userId`, `email`, `providerInfo`, and database paths into thrown `Error` strings, and admin write helpers lacked early `isAdmin` checks. | Low | Fixed | Sanitized `handleFirestoreError` to throw plain messages without auth/path payloads and added explicit `isAdmin && user` checks to all admin mutation functions. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Admin UI Route (`/admin`) | `src/pages/AdminPage.tsx` | Gates dashboard rendering on verified Google Auth + owner/backup admin status; backed by server-enforced Firestore security rules on all collections. |
| Database Queries & Row-Level Security | `firestore.rules`, `api/cloudinary-sign.ts` | Uses Cloud Firestore (NoSQL, zero raw SQL queries); every Firestore document path and query uses parameterized SDK constraints and URL-encoded REST segments (`encodeURIComponent`), protected by default-deny rules and per-collection document policies across all 11 collections. |
| Webhooks Audit | `api/`, `src/` | Verified zero Stripe or third-party payment/webhook endpoints exist in the application. |
| Secret Management & `.gitignore` | `.gitignore`, `.env.example`, `src/firebase.ts` | Explicitly lists `.env` and `.env*` in `.gitignore`; zero `.env` files or hardcoded `AIza` / `sk-` / `ghp_` / `CLOUDINARY_API_SECRET` credentials exist in the current repository workspace. |
| URL & Script Injection Protection | `src/lib/urlSafety.ts`, `src/lib/enquirySchema.ts`, `firestore.rules` | Rejects `<script>`, `<iframe>`, `<object>`, `<embed>`, `<svg>`, `<style>`, `javascript:`, `vbscript:`, `data:text/html`, and inline event handlers across browser validation and server-side Firestore rules. |

## PoC Verification

### 1. Unauthenticated / Non-Admin Call to `/api/cloudinary-sign`
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Server-Side Sign-In Check on Upload Endpoint |
| Impact | High |
| Affected File | `api/cloudinary-sign.ts:198-280` |
| Test Scenario | `POST /api/cloudinary-sign` sent with no `Authorization` header or with a non-admin Firebase ID token (`viewer@example.com`). |

#### How It Was Fixed
Created a server-side Vercel endpoint that verifies the Bearer Firebase ID token via Firebase Identity Toolkit and checks admin authorization against Cloud Firestore before signing upload parameters. Updated `src/lib/storageUpload.ts` so `401`/`403` responses abort immediately without falling back.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at `handler` (`api/cloudinary-sign.ts:198`) | Origin and `POST` method validated first (`403` on disallowed origin, `405` on non-POST) |
| 2 | Missing/invalid `Authorization: Bearer` header checked (`api/cloudinary-sign.ts:218-224`) | Returns `401 Authentication required` |
| 3 | Token verified via `verifyFirebaseToken` (`api/cloudinary-sign.ts:254`) | Unverified/invalid tokens return `401` |
| 4 | Admin status verified via `isVerifiedServerAdmin` (`api/cloudinary-sign.ts:266`) | Non-admin accounts return `403 Administrator privileges required` |

#### Conclusion
**Fix Verified** — Unauthenticated callers and non-admin users are rejected on the server before any upload signature is issued.

### 2. Oversized or Disallowed File Type Sent to `/api/cloudinary-sign`
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Server-Side Upload Type & Size Enforcement |
| Impact | High |
| Affected File | `api/cloudinary-sign.ts:294-335` |
| Test Scenario | Authorized caller sends `mimeType: "image/svg+xml"` or `sizeBytes: 25000000` (25 MB) to `/api/cloudinary-sign`. |

#### How It Was Fixed
Added strict allowlist validation for `folder`, `mimeType` (`image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/avif`), and `sizeBytes` (`1..10485760`), and bound Cloudinary's signed `allowed_formats` parameter directly into the HMAC/SHA-1 signature.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `SAFE_FOLDER_RE` validates `body.folder` (`api/cloudinary-sign.ts:295`) | Rejects invalid folders with `400` |
| 2 | `ALLOWED_MIME_TYPES` validates `body.mimeType` (`api/cloudinary-sign.ts:301`) | Rejects `image/svg+xml` / executables with `400` |
| 3 | `sizeBytes > MAX_UPLOAD_BYTES` checked (`api/cloudinary-sign.ts:316`) | Rejects > 10 MB uploads with `413` |
| 4 | Cloudinary signature binds `allowed_formats=avif,gif,jpeg,jpg,png,webp` (`api/cloudinary-sign.ts:330`) | Prevents signature reuse for non-image payloads |

#### Conclusion
**Fix Verified** — Disallowed MIME types, non-image scripts (such as SVG), and oversized files are blocked server-side before signing.

### 3. Script Injection Payload Submitted to Contact Enquiries
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unfiltered Script Tags in Form Input & Database Rules |
| Impact | High |
| Affected File | `firestore.rules:17-21, 265-275` & `src/lib/enquirySchema.ts:4-51` |
| Test Scenario | Visitor submits `description: "Need logo <script>alert(1)</script>"` via the contact form or direct Firestore `create` request. |

#### How It Was Fixed
Blocked dangerous HTML tags (`<script>`, `<iframe>`, `<object>`, `<embed>`, `<svg>`, `<style>`), dangerous URI schemes (`javascript:`, `vbscript:`, `data:text/html`), and inline event handlers in Zod schema validation (`enquirySchema.ts`), submission helpers (`PortfolioContext.tsx`), and server-side Firestore Security Rules (`hasNoScript()`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Form validation runs `enquirySchema` (`src/lib/enquirySchema.ts:43-50`) | Blocks submission in UI (`containsDangerousMarkup`) |
| 2 | Even if bypassed, direct write reaches Firestore `match /enquiries/{enquiryId}` (`firestore.rules:404`) | `isValidEnquiry` evaluates `hasNoScript(data.description)` |
| 3 | Regex matches `<script>...</script>` (`firestore.rules:19`) | Server denies write with `PERMISSION_DENIED` |

#### Conclusion
**Fix Verified** — Script payloads are blocked both in the client validator and on the Firestore database server.

### 4. Secondary Admin Reading `accessConfig/primaryOwner`
#### Summary
| Field | Value |
|---|---|
| Issue Type | Overly Permissive Document Read Rule |
| Impact | Medium |
| Affected File | `firestore.rules:460-465` |
| Test Scenario | Authenticated account listed in `/admins/{uid}` issues `getDoc('/accessConfig/primaryOwner')`. |

#### How It Was Fixed
Changed `allow get` on `/accessConfig/{configId}` from `isAdmin()` to `canManageAccess()` (or the verified primary owner email checking delist status).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at Firestore `match /accessConfig/{configId}` (`firestore.rules:460`) | Server evaluates `allow get` rule |
| 2 | `canManageAccess()` checks `isOwnerEmail() \|\| (isPrimaryDelisted() && isBackupAdmin())` (`firestore.rules:61-63`) | Standard `/admins/{uid}` returns `false` |
| 3 | Request fails primary email equality check (`firestore.rules:463`) | Rejected server-side with `PERMISSION_DENIED` |

#### Conclusion
**Fix Verified** — Secondary admin UIDs can no longer read `codeHash` or recovery metadata from `accessConfig/primaryOwner`.
