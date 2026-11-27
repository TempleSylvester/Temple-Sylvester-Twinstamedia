# Security Specification & Dirty Dozen Test Payloads

## 1. Data Invariants
1. **Admin Authority**: Only verified administrator accounts (`request.auth.token.email_verified == true` and either matching the bootstrapped owner email, present in `/admins/{uid}`, or email-allowlisted in `/backupAdmins/{emailKey}`) can create, update, or delete `projects`, `categories`, `services`, `testimonials`, `siteContent`, or `media`.
2. **Owner-Only Backup Delegation**: Only the verified primary owner email (`templesylvester4all@gmail.com`) may list, create, update, or delete `/backupAdmins/{emailKey}` documents; backup admins cannot escalate or manage backup email allowlists.
3. **Draft & Hidden Item Privacy**: Public visitors can only `get` or `list` `/projects/{projectId}` when `resource.data.status == 'published'`, `/services/{serviceId}` when `resource.data.visible == true`, and `/testimonials/{testimonialId}` when `resource.data.visible == true`.
4. **Media Library Isolation**: `/media/{mediaId}` is readable and writable exclusively by `isAdmin()`. Uploaded image binaries live in Firebase Storage, never inside Firestore documents.
5. **Enquiry PII Isolation**: Public visitors may create `/enquiries/{enquiryId}` only with `status == 'new'`, `createdAt == request.time`, bounded string lengths, and exact allowed keys. Reading, listing, updating, or deleting enquiries is restricted to `isAdmin()`.
6. **Path & Timestamp Integrity**: Every document ID must match `^[a-zA-Z0-9_-]{1,128}$` (or normalized lowercase email pattern for `/backupAdmins/{emailKey}`). Creation timestamps must equal `request.time` and remain immutable on updates.

## 2. The Dirty Dozen Adversarial Payloads
1. Unauthenticated user attempts to create a project in `/projects/evil-1`. -> `PERMISSION_DENIED`
2. Authenticated non-admin user attempts to publish a project. -> `PERMISSION_DENIED`
3. Unauthenticated user queries `/projects` without `status == 'published'` filter (attempting to read drafts). -> `PERMISSION_DENIED`
4. Public visitor attempts to read a draft project directly via `getDoc('/projects/draft-1')`. -> `PERMISSION_DENIED`
5. Unauthenticated user attempts to read `/enquiries` (PII leak attempt). -> `PERMISSION_DENIED`
6. Unauthenticated user submits an enquiry with `status: 'reviewed'` or a backdated `createdAt`. -> `PERMISSION_DENIED`
7. Unauthenticated user submits an enquiry with a shadow field `isAdmin: true`. -> `PERMISSION_DENIED`
8. Non-admin authenticated user with unverified email matching admin address attempts write (`email_verified: false`). -> `PERMISSION_DENIED`
9. Non-admin or backup admin attempts to write to `/backupAdmins/{emailKey}` or `/admins/{uid}` to escalate privileges. -> `PERMISSION_DENIED`
10. Non-admin user attempts to read `/media` library metadata or `/backupAdmins` list. -> `PERMISSION_DENIED`
11. Attacker attempts ID poisoning with a 300-char invalid document ID `/projects/aaa...$bad`. -> `PERMISSION_DENIED`
12. Admin or attacker attempts to inject a >2000 char URL or >16 gallery items or shadow field into `/projects` or `/siteContent`. -> `PERMISSION_DENIED`
