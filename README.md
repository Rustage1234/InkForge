# InkForge

A gamified, AI-powered creative writing platform with a dark fantasy / RPG aesthetic — XP, streaks, achievements, in-app currency, world-building tools, and AI writing assistance, built on React + Base44.

Live app: [inkantation.base44.app](https://inkantation.base44.app)

---

## Tech stack

- **Frontend:** React + Vite
- **Routing:** React Router v6
- **Styling:** Tailwind CSS
- **Backend:** [Base44](https://base44.com) (hosted auth, database entities, file storage, integrations)
- **UI primitives:** Radix UI

---

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

Create a `.env.local` file in the project root:

```
VITE_BASE44_APP_ID=6a5b0b7cac7673a6f0bd4c31
VITE_BASE44_APP_BASE_URL=https://inkantation.base44.app
```

`.env.local` is git-ignored — it will never be committed. Note that Vite still bakes these values into the production JS bundle at build time; they are not secrets (they're just routing info the client needs to reach the right backend), so this is expected and fine.

### 3. Run the dev server

```bash
npm run dev
```

Open the printed URL — usually **http://localhost:5173**.

### Other scripts

```bash
npm run build       # production build → /dist
npm run preview     # serve the production build locally
npm run lint         # eslint
npm run lint:fix     # eslint with autofix
npm run typecheck    # tsc via jsconfig.json
```

---

## Known limitation: auth doesn't work purely on localhost

Base44's hosted login (`inkantation.base44.app/login`) is designed to redirect back to your **live/published domain** after a successful sign-in — not to `localhost`. This is a security measure (redirect destinations are whitelisted per-app), not a bug in this codebase.

### Workaround: the Dev Auth Sync widget

In dev mode only (`npm run dev`), a small widget appears in the bottom-right corner of the app:

1. Click **🔑 dev auth**
2. Click **"Open live site to log in"** — logs in on `inkantation.base44.app` in a new tab
3. In that tab, open DevTools → Application → Local Storage → copy the value of `base44_access_token`
4. Paste it into the widget on `localhost` and click **Sync token**

Your local session is now authenticated as that user. The token is remembered, so next time you'll just see a one-click **🔑 Re-sync** button instead of the full paste flow. If the token expires, use the small "wrong code? change it here" link under the Re-sync button to paste a fresh one.

This widget (`src/components/dev/DevAuthSync.jsx`) is stripped out of production builds automatically (`import.meta.env.DEV` gate) — real users never see it.

---

## Fixes applied after the initial Base44 export

The project as exported from Base44 had several issues that had to be corrected before it would run locally. Documented here in case a future re-export reintroduces them.

### 1. `vite.config.js` — missing plugin import
The config called `base44(...)` without importing `base44` from `@base44/vite-plugin`, causing `ReferenceError: base44 is not defined` on every `npm run dev`.

**Fix:** added `import base44 from '@base44/vite-plugin'`.

### 2. `index.html` (and `README.md`) — stray injected script
A leftover mock snippet (`const db = globalThis.__B44_DB__ || {...}`) was prepended above the `<!doctype html>` declaration, breaking HTML parsing and causing the browser to render the file as raw text instead of a page.

**Fix:** removed the stray line.

### 3. Missing `public/manifest.json`
`index.html` linked to `/manifest.json`, but the file didn't exist in the export, so Vite served `index.html` as a fallback — producing a "Manifest: Line 1, column 1, Syntax error" console warning.

**Fix:** added a minimal valid `manifest.json`. Cosmetic only (PWA metadata); doesn't affect app function.

### 4. `src/api/base44Client.js` — dead stub instead of a real client
The exported client file only contained a no-op mock (`auth.isAuthenticated` returning `false`, no `redirectToLogin`, empty `entities` proxy, etc.), rather than an actual `createClient()` call. Every component that needed `db` fell back to this same broken stub, so the UI rendered but no buttons or data actions worked (`db.auth.redirectToLogin is not a function`, etc.).

**Fix:** rewrote `base44Client.js` to call `createClient()` from `@base44/sdk` using the app ID / base URL from `.env.local`, and assign the result to `globalThis.__B44_DB__` so any component still checking that global picks up the real client.

### 5. Unwanted Firebase migration
67 components were found importing `db` from `src/api/db.js` — a full Firebase Auth / Firestore / Storage reimplementation of the same interface — instead of the Base44 client. `firebase` wasn't even listed in `package.json`, and no Firebase config existed in `.env.local`, so this caused `Failed to resolve import "firebase/auth"` build errors.

**Fix:** repointed all 67 imports from `@/api/db` to `@/api/base44Client`, then deleted `src/api/db.js` and `src/lib/firebase.js`. Base44 is this project's intended and only backend.

---

## Project structure

```
src/
  api/
    base44Client.js     # Base44 SDK client (the real `db`)
  components/
    dev/
      DevAuthSync.jsx   # dev-only local auth helper (see above)
    ...                 # feature components (desk, worldbuilding, community, admin, etc.)
  lib/
    AuthContext.jsx      # auth state provider
    SanctumContext.jsx
  pages/                 # route-level pages (Home, Desk, Projects, Engine, Shop, ...)
  App.jsx                # routes + providers
  main.jsx                # entry point
public/
  manifest.json
  robots.txt
  sitemap.xml
base44/                  # Base44 entity schema definitions (.jsonc)
```

---

## Deployment

The canonical deployment is Base44's own hosting (`inkantation.base44.app`) Made by me, managed via the Base44 dashboard/editor. `npm run build` produces a standard static `/dist` bundle if you need to deploy elsewhere, but auth (hosted login/redirect) is tied to whatever domain is registered as authorized in the Base44 app settings.
