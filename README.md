# Electron + Vue 3 Starter

A minimalist, security-hardened starter for Electron (TypeScript) + Vue 3 (Vite).

## Prerequisites

- **Node.js** `>=22.22.2` or `>=24.15.0`

## Structure

- `src/electron/` — Electron main process (`main.ts`, `security.ts`, `utils.ts`) and CommonJS sandboxed preload (`preload.cts` → `dist-electron/preload.cjs`)
- `src/ui/` — Vue 3 renderer (Composition API `<script setup>`, bundled by Vite into `dist-vue/`)
- `scripts/` — Dev orchestrator (`dev.js`) and `@electron/fuses` packaging hook (`afterPack.js`)
- `tests/` — Vitest unit tests

## Install

```bash
git clone https://github.com/rynBenAmor/electron-vue-starter.git
cd electron-vue-starter
npm install
```

## Scripts

```bash
npm run dev          # Start Vite dev server, TypeScript watch, and Electron
npm run build        # Clean + build Electron main/preload and Vue renderer
npm run lint         # Run ESLint across JS, TS, and Vue files
npm run typecheck    # Type-check src/electron without emitting files
npm run test         # Run Vitest unit tests once
npm run dist:win     # Package Windows builds into release/
npm run dist:mac     # Package macOS (arm64) build into release/
npm run dist:linux   # Package Linux (x64) build into release/
```

## Security Defaults

- **Renderer isolation:** `nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`, `webSecurity: true`, `allowRunningInsecureContent: false`.
- **Sandboxed preload:** `src/electron/preload.cts` compiles to CommonJS (`dist-electron/preload.cjs`) and exposes only a minimal, validated `window.ElectronAPI`.
- **Production CSP & custom protocol:** Production builds serve `dist-vue/` over a privileged `app://bundle` protocol with strict `Content-Security-Policy` HTTP headers (plus build-time `<meta>` defense-in-depth) and path-traversal checks.
- **Navigation guards:** External links open in the OS browser only for validated `https:` URLs; unexpected window navigations and popups are blocked.
- **Electron Fuses:** `scripts/afterPack.js` flips `@electron/fuses` (`RunAsNode: false`, `EnableNodeOptionsEnvironmentVariable: false`, `EnableNodeCliInspectArguments: false`, `EnableEmbeddedAsarIntegrityValidation: true`, `OnlyLoadAppFromAsar: true`, `EnableCookieEncryption: true`, `GrantFileProtocolExtraPrivileges: false`).

## Before Production Release (TODO)

- **App identity & icons:** Replace `appId`, `productName`, `copyright` in `electron-builder.json`, and provide platform-native `.ico` / `.icns` icons if desired.
- **Code signing & notarization:** Configure Apple Developer ID + notarization (macOS) and Authenticode signing (Windows) before shipping to end users.
- **Auto-updates:** Intentionally omitted from this starter; add `electron-updater` when a release channel is ready.
