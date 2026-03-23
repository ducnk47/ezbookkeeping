---
name: ezbookkeeping-cloud-agents-starter
description: Run, lint, and test the ezBookkeeping frontend (Vue/Vite), wire the dev server to a backend, interpret server-side settings exposed as window.EZBOOKKEEPING_SERVER_SETTINGS, and use area-specific test workflows. Use when setting up the repo, debugging CI, or validating UI vs lib changes.
---

# ezBookkeeping — Cloud agent starter (frontend)

This repository is the **web client** for ezBookkeeping (Vue 3, Vite, Vuetify + Framework7). The **HTTP API and authentication** are implemented by the separate Go server (not in this tree). Treat anything under `/api`, OAuth redirects, avatars, and `server_settings.js` as **backend-provided**.

## One-time setup

1. **Node.js** — Use a current LTS release; the project has no `engines` field in `package.json`.
2. **Install dependencies** (from repo root):

```bash
npm install
```

3. **Optional: API CLI tools** — If you need scripted API calls against a running server, see the skill **`skills/ezbookkeeping/SKILL.md`** and `skills/ezbookkeeping/scripts/ebktools.sh` (requires `EBKTOOL_SERVER_BASEURL` and `EBKTOOL_TOKEN`).

---

## Commands (repo root)

| Command | Purpose |
| --- | --- |
| `npm run serve` | Vite dev server (see **Vite dev server** below). |
| `npm run build` | Production bundle to `dist/`. |
| `npm run serve:dist` | Preview the production build (`vite preview`). |
| `npm run lint` | `vue-tsc --noEmit` then `eslint . --fix` (can take several minutes on a full tree). |
| `npm test` | Jest; see **Unit tests (`src/lib`, calendar)**. |

Run `lint` and `test` before pushing changes that touch TypeScript/Vue or `src/lib`.

---

## Vite dev server

- **Dev URL:** `http://127.0.0.1:8081/` (or the host shown in the terminal). **`index.html`** redirects to `desktop.html` or `mobile.html` based on user-agent.
- **Explicit entry points:** `http://127.0.0.1:8081/desktop.html`, `http://127.0.0.1:8081/mobile.html`.
- **Port:** `8081` is fixed in `vite.config.ts` (`strictPort: true`). If it is busy, stop the other process or adjust config locally (not committed unless the team agrees).
- **Proxy:** In development, paths such as `/api`, `/oauth2`, `/avatar`, `/server_settings.js` are proxied to **`http://127.0.0.1:8080/`**. So you typically run the **Go backend on 8080** and the **Vite app on 8081**.

Without a backend on 8080, login and API calls fail; `server_settings.js` may not load. For a quick **end-to-end** check without a local server, use the public demo linked from the root `README.md`.

---

## Backend: login and API

**Local backend (recommended for real login and API tests):**

```bash
docker run -p 8080:8080 mayswind/ezbookkeeping
```

Then start the frontend (`npm run serve`) and open the app on **8081**; the proxy forwards API traffic to **8080**.

**Register / log in** through the UI as you would as a user. **API tokens** (if enabled by the server) are created in user settings and can be used with `ebktools` or direct `/api` calls.

There are **no Vite-style feature-flag env vars** in this repo; capability flags come from the server (see below).

---

## Server settings (“feature flags”) — `window.EZBOOKKEEPING_SERVER_SETTINGS`

The HTML entry points load `./server_settings.js`, which sets **`window.EZBOOKKEEPING_SERVER_SETTINGS`**. The UI reads these via **`src/lib/server_settings.ts`** (e.g. `isOAuth2Enabled()`, `isTransactionPicturesEnabled()`). Keys are **short** (e.g. `a`, `o`, `r`, `mcp`, `llmt`).

**Practical guidance for agents:**

- **Do not guess** key meanings — open `src/lib/server_settings.ts` and use the `get*` / `is*` functions as the source of truth.
- **Changing behavior** for local UI work without the backend is not officially scaffolded here. Options: run the real server (settings match production), or use browser devtools / a temporary local proxy only if your workflow allows it (any hack should stay uncommitted).

---

## Codebase areas and how to test them

### Desktop UI (`src/views/desktop/`, `src/desktop.html`, `desktop-main.ts`)

- **Run:** `npm run serve` → open `http://127.0.0.1:8081/desktop.html` (or rely on `index.html` desktop redirect).
- **Verify:** Exercise flows that touch Vuetify views (transactions, settings, import). OAuth and email verification need backend routes and mail/OIDC configuration.
- **Automated:** No dedicated desktop component test suite; rely on `npm run lint` and manual or E2E (if added elsewhere).

### Mobile UI (`src/views/mobile/`, `src/mobile.html`, `mobile-main.ts`)

- **Run:** Same dev server → `http://127.0.0.1:8081/mobile.html` or use a mobile user-agent so `index.html` loads mobile.
- **Verify:** Framework7 + Vue pages (home, transactions, settings). PWA/service worker behavior is more visible in production build (`npm run build` + `npm run serve:dist`).

### Shared libraries (`src/lib/`, `src/core/`, models, stores)

- **Run unit tests:** `npm test`.
- **Target one file:** `npx jest path/to/__tests__/file.ts` (Jest matches `**/__tests__/**/*.[jt]s?(x)` per `jest.config.ts`).
- **Today’s suites:** `src/lib/__tests__/fiscal_year.ts`, `src/lib/calendar/__tests__/chinese_calendar.ts` (large datasets — full run can take **~10+ seconds**).

### Locales (`src/locales/`)

- **Lint:** `npm run lint` catches many TS issues; JSON edits should remain valid UTF-8.
- **Manual:** Switch language in the app after login.

### Maps (`src/lib/map/`)

- **Behavior** depends on `getMapProvider()` and related keys from `server_settings.js` plus third-party map scripts. Full verification needs a browser and often external API keys from the server.

### Templates / prompts (`templates/`)

- Static templates (e.g. email). Validate by inspection or by triggering the backend features that render them.

---

## Updating this skill

When you discover a new **command**, **port**, **proxy path**, **test location**, or **server_settings** key behavior:

1. **Change the relevant section** in this file (`skills/cloud-agents-starter/SKILL.md`) in the same commit as the code or in a small follow-up, so the runbook stays accurate.
2. **Prefer pointers** over duplication: e.g. “see `src/lib/server_settings.ts`” instead of copying every key.
3. If you add **Jest tests**, note the path under **Shared libraries** and any **non-default** `jest` CLI usage.

Keep this document **minimal**: setup, run, test, backend wiring, and where to look for “flags” — not full product documentation.
