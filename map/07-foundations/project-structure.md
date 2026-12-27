---
status: in-progress
guidance: 1
---

## Decision

- `src/`: the SPA, in layers (pages → features → core/shared → adapters; CLAUDE.md "Architecture").
- `supabase/`: migrations, Deno Edge Functions, SQL tests.
- `functions/`: Cloudflare Pages middleware that serves the landing at `/`.
- `landingpage/`: the landing, a separate Vite project.
- `scripts/`: build, database and token tools.

## Tasks

- Explain or remove the unclear top-level folders: `landingpage-v2/` (46 files), `archive/`, `.audit/`, `.specify/` + `specs/`, `tools/`, `evals/`, `figma-plugin/`, `geom.json`, and the untracked `Brands/`, `brand-vision/` and `new-ui/`. The README describes none of them; it is still the Lovable boilerplate.
- Make the build fail when client code imports server-only code. Nothing stops `src/` from importing `supabase/functions/_shared` (Deno) or a service-role helper.

## Evidence

- `git ls-files | cut -d/ -f1 | sort | uniq -c`
- README.md (Lovable template), CLAUDE.md "Two Projects in One Repo"
