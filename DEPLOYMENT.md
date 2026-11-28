# Production Deployment & Content Management Guide

## 1. Firebase Configuration & Security Rules
This application connects both the public portfolio and the private `/admin` dashboard to Firebase using the local gitignored `firebase-applet-config.json` (see `firebase-applet-config.example.json`), with optional `VITE_FIREBASE_*` overrides if deploying outside AI Studio.

- **Authentication**: Google Sign-In is enabled. Public account creation is disabled. Only the configured primary owner Google account, allowlisted `/backupAdmins/{email}` accounts, or UIDs listed in `/admins/{uid}` are granted access.
- **Firestore Rules (`firestore.rules`)**:
  - Public visitors can only read `published` projects, `visible` services, `categories`, and `siteContent`.
  - Draft projects, `/media`, and `/enquiries` remain strictly private to the administrator.
  - Public visitors can submit new project enquiries (`status: 'new'`).
- **Firebase Storage Rules (`storage.rules`)**:
  - Enable **Firebase Storage** in your Firebase Console (`Build -> Storage -> Get Started`) if not already initialized, then deploy `storage.rules`:
    ```bash
    firebase deploy --only firestore:rules,storage
    ```

## 2. Managing Content After Deployment (Zero-Redeploy Workflow)
Once deployed, navigate to `/admin` and sign in with your authorized Google account:
1. Click **Initialize Database Content** on the Overview screen (first time only) to populate editable starter projects, categories, services, and copy into Firestore.
2. Upload images in **Media Library** (stored in Firebase Storage, indexed in Firestore).
3. Create or edit case studies in **Projects**, toggle **Draft / Published** and **Featured**, and reorder items.
4. Edit **About Me**, **Contact Information**, **Services**, **Categories**, and **Website Content** directly in `/admin`. Changes propagate to the live public website immediately without rebuilding or redeploying.

## 3. Production Build & Custom Domain
Build the production bundle:
```bash
npm run build
```
Deploy the `dist/` output to Firebase Hosting (`firebase deploy --only hosting`) or Vercel / Cloud Run / Cloudflare Pages (`vercel.json` is included for SPA route rewrites).

### Deploying via GitHub & Vercel
Because `firebase-applet-config.json` is gitignored so no API configuration is pushed to GitHub, connect Firebase on Vercel by adding these Environment Variables in **Vercel → Project → Settings → Environment Variables** (either individually or as a single `VITE_FIREBASE_CONFIG` JSON string):
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_DATABASE_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_APP_ID`

After adding the variables, redeploy on Vercel and add your Vercel hostname (e.g. `temple-sylvester-twinstamedia.vercel.app`) to **Firebase Console → Authentication → Settings → Authorized domains**.

To connect a custom domain later:
1. In **Firebase Console -> Hosting -> Add custom domain** (or your hosting provider's Domain settings), enter your domain (e.g. `studio.yourdomain.com`).
2. Add the provided `A` / `TXT` DNS verification records at your domain registrar.
3. Add your custom domain to **Firebase Console -> Authentication -> Settings -> Authorized domains** so Google Sign-In works seamlessly on your custom domain.
