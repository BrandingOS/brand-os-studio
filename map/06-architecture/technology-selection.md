---
status: in-progress
key: true
stack: [React, TypeScript, Vite, Tailwind CSS, Radix UI, Zustand, React Router, Supabase, PostgreSQL, Deno, Cloudflare Pages, Vitest, Playwright]
guidance: 2
---

## Decision

A Vite 5 + React 18 + TypeScript SPA (React Router 6, Zustand 5, Tailwind 3 with shadcn/Radix plus an in-house DS) on Supabase (Postgres + RLS, Auth, Storage, Deno Edge Functions), hosted on Cloudflare Pages with one Pages Function. Fabric.js 6 is the design canvas; html2canvas + jsPDF + JSZip do exports. The stack came from a Lovable scaffold (README) and was kept; no record of alternatives weighed.

## Tasks

- [ ] Remove or justify overlapping/unused dependencies: `tldraw`, `html-to-image` and `@anthropic-ai/sdk` have 0 imports in `src/`; `react-icons` (1 file) beside `lucide-react` (359); shadcn/Radix beside `src/shared/ds` (see 05-design/design-system).
- [ ] Map each non-functional requirement (03-product-definition) to the part of the stack that meets it.
- [ ] Record why this stack (and what was rejected) — see decision-records.

## Evidence

- package.json, vite.config.ts, tailwind.config.ts, components.json, supabase/functions/, functions/_middleware.ts
- landingpage/package.json (separate Vite + React + framer-motion project)
- Import counts (scratch grep, 2026-12-22): lucide-react 359, three 10, fabric 10, recharts 3, framer-motion 2, react-icons 1, pixi.js 1, @tanstack/react-query 1, tldraw 0, html-to-image 0
