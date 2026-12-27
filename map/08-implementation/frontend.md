---
status: in-progress
stack: [Vite, React, React Router, Zustand, Tailwind CSS, Fabric.js]
guidance: 3
---

## Decision

A Vite + React 18 SPA with React Router v6.

- Studio (`/b/:slug/*`) is the canonical UI. Classic (`/a/:slug/*`) gets bug fixes only.
- The design system lives in `src/shared/ds`.
- The landing page is a separate build, served at `/` by `functions/_middleware.ts`.

## Tasks

- Make a made-up address return 404. `public/_redirects` is `/* /index.html 200`, and `curl https://demo.brandingos.ai/this-does-not-exist-xyz` → **200**. React Router's `*` route renders `NotFound` with that 200.
- Sweep for placeholders, dead links and handler-less buttons. Known ones: Brand Kit Photos/About cards are placeholder grids, Bento "Save coming soon", `/b/:slug/brandkit/mockups` "coming soon".
- Check every main screen with the network cut, and add a message and a retry where one is missing.
- Check every main page at phone width.
- Search a fresh build for each secret. A grep of the local `dist/` (2026-08-16) found only the literal placeholder `"sk-ant-…"`, not a key.

## Evidence

- src/App.tsx (routes, `path="*"` at :872), public/_redirects, functions/_middleware.ts
- CLAUDE.md "UI Architecture", "Brand Kit… Open active debt", "Bento… does not persist"
