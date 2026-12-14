# Google OAuth 2.0 Authentication Guide

This guide explains how Google OAuth 2.0 is integrated into MeshForge and how to configure Google Cloud Console, environment variables, local testing, and production deployments.

---

## 1. Authentication Architecture Overview

MeshForge uses **Passport.js (`passport-google-oauth20`)** with stateless, HMAC-signed `httpOnly` OAuth state verification and application **JWTs stored inside HTTP-only cookies (`meshforge_token`)**:

1. User clicks **Continue with Google** on `/login` or `/register` (`GoogleAuthButton.tsx`).
2. Browser navigates to `GET <BACKEND_URL>/api/auth/google?redirectTo=/dashboard`.
3. Backend generates a cryptographically random `nonce`, wraps `{ purpose: "google_oauth_state", nonce, redirectTo }` in a 10-minute signed `httpOnly` cookie (`meshforge_oauth_state`), and redirects to Google's consent screen requesting `profile` and `email` scopes.
4. User signs in with Google.
5. Google redirects to `GET <BACKEND_URL>/api/auth/google/callback?code=...&state=...`.
6. Backend verifies Google error flags, performs constant-time verification between `req.query.state` and `meshforge_oauth_state` (+ Redis one-time nonce consumption when Redis is running), clears the state cookie, exchanges the code via Passport, checks `email_verified === true`, and calls `findOrCreateGoogleUser`.
7. Backend issues an application JWT cookie (`meshforge_token`, `httpOnly: true`) and redirects to `${FRONTEND_URL}/dashboard` (or a validated relative `redirectTo`).
8. Frontend `AuthProvider` verifies session state via `GET /api/auth/me` using Axios with `withCredentials: true`.

---

## 2. Create a Google Cloud Project

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Click the project selector at the top left and choose **New Project**.
3. Name your project (for example, `MeshForge 3D Studio`) and click **Create**.
4. Select the new project.

---

## 3. Configure the OAuth Consent Screen

1. Go to **APIs & Services → OAuth consent screen** (or **Google Auth Platform → Branding / Audience**).
2. Choose **External** (or **Internal** for Google Workspace-only deployments) and click **Create**.
3. Fill in:
   - **App name**: `MeshForge`
   - **User support email**: your email address
   - **Developer contact information**: your email address
4. Under **Scopes**, add:
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`
   - `openid`
5. Under **Test users** (while publishing status is *Testing*), add any Google accounts you plan to test locally.

---

## 4. Create Google OAuth Credentials

1. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
2. Set **Application type** to **Web application**.
3. Give it a name (e.g., `MeshForge Local Dev`).

---

## 5. Authorized JavaScript Origins

Add your frontend and backend origins:

- Local development:
  - `http://localhost:3000`
  - `http://localhost:4000` *(or `http://localhost:5000` if you set `PORT=5000`)*
- Production:
  - `https://app.yourdomain.com`
  - `https://api.yourdomain.com`

---

## 6. Authorized Redirect URIs

Add your exact backend callback URL(s):

- Local development (default repo port `4000`):
  - `http://localhost:4000/api/auth/google/callback`
- If running backend on port `5000`:
  - `http://localhost:5000/api/auth/google/callback`
- Production:
  - `https://api.yourdomain.com/api/auth/google/callback`

Click **Create** and copy your **Client ID** and **Client Secret**.

---

## 7. Configure `.env`

Copy `.env.example` to `.env` in the repository root and set:

```env
NODE_ENV=development
PORT=4000
FRONTEND_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3000
MONGODB_URI=mongodb://localhost:27017/meshforge_3d
REDIS_URL=redis://localhost:6379

JWT_SECRET=replace-with-a-64-char-random-secret
JWT_EXPIRES_IN=7d
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax

GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:4000/api/auth/google/callback
```

> Never commit `.env` or expose `GOOGLE_CLIENT_SECRET` or `JWT_SECRET` in frontend `NEXT_PUBLIC_*` variables.

---

## 8. Run Frontend and Backend Locally

Start MongoDB & Redis locally (or via Docker), build shared packages / backend, and run both apps:

```bash
# Terminal 1 — Backend API
npm run dev:backend

# Terminal 2 — Frontend Studio
npm run dev:web
```

---

## 9. Test Google Authentication Locally

1. Navigate to `http://localhost:3000/login` or `http://localhost:3000/register`.
2. Click **Continue with Google**.
3. Complete sign-in on Google's consent screen.
4. Verify you are redirected to `http://localhost:3000/dashboard`, `meshforge_token` is present as an `HttpOnly` cookie, and `GET /api/auth/me` returns your profile (`provider: "google"`).
5. Test negative flows:
   - Cancel on Google's consent screen → returns to `/login?oauthError=oauth_cancelled`.
   - Sign in with an email already registered via email + password → safely blocked (`oauthError=provider_conflict`) to prevent account takeover.
   - Click **Logout** → clears cookie and redirects to `/login`.

---

## 10. Production OAuth & Cross-Origin Cookie Setup

For production (`NODE_ENV=production`):

- Set HTTPS URLs everywhere:
  ```env
  NODE_ENV=production
  FRONTEND_URL=https://app.yourdomain.com
  CORS_ORIGIN=https://app.yourdomain.com
  BACKEND_PUBLIC_URL=https://api.yourdomain.com
  GOOGLE_CALLBACK_URL=https://api.yourdomain.com/api/auth/google/callback
  ```
- If `app.yourdomain.com` and `api.yourdomain.com` share the same root domain, `COOKIE_SAME_SITE=lax` and `COOKIE_SECURE=true` work across subdomains.
- If the frontend and backend are on completely different domains (cross-site), set:
  ```env
  COOKIE_SECURE=true
  COOKIE_SAME_SITE=none
  ```
- CSRF protection (`csrfOriginProtection`) enforces `Origin` / `Referer` validation against `CORS_ORIGIN` and `FRONTEND_URL` on all cookie-authenticated mutating requests.
