# Production Deployment & Content Management Guide

## 1. Firebase Configuration & Security Rules
This application connects both the public portfolio and the private `/admin` dashboard to Firebase using the local gitignored `firebase-applet-config.json` (see `firebase-applet-config.example.json`), with optional `VITE_FIREBASE_*` overrides if deploying outside AI Studio.

- **Authentication**: Google Sign-In is enabled. Public account creation is disabled. Only the configured primary owner Google account, allowlisted `/backupAdmins/{email}` accounts, or UIDs listed in `/admins/{uid}` are granted access.
- **Firestore Rules (`firestore.rules`)**:
  - Public visitors can only read `published` projects, `visible` services, `categories`, and `siteContent`.
  - Draft projects, `/media`, and `/enquiries` remain strictly private to the administrator.
  - Public visitors can submit new project enquiries (`status: 'new'`).
- **Image Uploads (Cloudinary Direct Upload)**:
  - Media Library, project images, portrait photo, brand logo, and Open Graph banners upload directly to **Cloudinary** (free tier supported, no billing required).
  - Create a free Cloudinary account, go to **Settings → Upload → Upload presets → Add upload preset**, set **Signing Mode** to **Unsigned**, and save the preset name alongside your **Cloud Name**.

## 2. Managing Content After Deployment (Zero-Redeploy Workflow)
Once deployed, navigate to `/admin` and sign in with your authorized Google account:
1. Click **Initialize Database Content** on the Overview screen (first time only) to populate editable starter projects, categories, services, and copy into Firestore.
2. Upload images in **Media Library** (stored in Cloudinary, indexed in Firestore) or paste direct image URLs.
3. Create or edit case studies in **Projects**, toggle **Draft / Published** and **Featured**, and reorder items.
4. Edit **About Me**, **Contact Information**, **Services**, **Categories**, and **Website Content** directly in `/admin`. Changes propagate to the live public website immediately without rebuilding or redeploying.

## 3. Production Build & Custom Domain
Build the production bundle:
```bash
npm run build
```
Deploy the `dist/` output to Firebase Hosting (`firebase deploy --only hosting`) or Vercel / Cloud Run / Cloudflare Pages (`vercel.json` is included for SPA route rewrites).

### Deploying via GitHub & Vercel
Because `firebase-applet-config.json` is gitignored so no API configuration is pushed to GitHub, connect Firebase and Cloudinary on Vercel by adding these Environment Variables in **Vercel → Project → Settings → Environment Variables**:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_DATABASE_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_CLOUDINARY_CLOUD_NAME`
- `VITE_CLOUDINARY_UPLOAD_PRESET`

After adding the variables, redeploy on Vercel and add your Vercel hostname (e.g. `temple-sylvester-twinstamedia.vercel.app`) to **Firebase Console → Authentication → Settings → Authorized domains**.

#### Fixing `*.firebaseapp.com took too long to respond` (Same-Origin Auth Proxy)
If `temple-sylvester.firebaseapp.com` (or `<your-project>.firebaseapp.com`) times out on certain ISPs or mobile networks, this repository includes a built-in same-origin proxy (`/api/firebase-auth` via `vercel.json`):
1. Confirm `VITE_FIREBASE_PROJECT_ID` matches your actual Firebase Project ID (for this AI Studio project it is `gen-lang-client-0084121680`; if you created your own project `temple-sylvester`, use `temple-sylvester`) and `VITE_FIREBASE_AUTH_DOMAIN` is `<that-project-id>.firebaseapp.com` (no `https://`).
2. Add `VITE_FIREBASE_SAME_ORIGIN_AUTH=true` in **Vercel → Project → Settings → Environment Variables**.
3. In **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client IDs → Web client**, add `https://temple-sylvester-twinstamedia.vercel.app/__/auth/handler` under **Authorized redirect URIs**.
4. Ensure your Vercel domain is listed under **Firebase Console → Authentication → Settings → Authorized domains**, then trigger a fresh **Redeploy** on Vercel.

To connect a custom domain later:
1. In **Firebase Console -> Hosting -> Add custom domain** (or your hosting provider's Domain settings), enter your domain (e.g. `studio.yourdomain.com`).
2. Add the provided `A` / `TXT` DNS verification records at your domain registrar.
3. Add your custom domain to **Firebase Console -> Authentication -> Settings -> Authorized domains** so Google Sign-In works seamlessly on your custom domain.
