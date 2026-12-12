# Brand Director — for whoever builds a department

Read first: `specs/003-brand-director/spec.md`, `src/features/brand-director/core/{types,contracts,vocab,rng,geo,typeset,svg,color}.ts`,
and the two research reports in this folder. Then build ONLY your files.

- **Look at what you make.** `export PATH=/opt/homebrew/opt/node/bin:$PATH` then
  `scripts/brand-bench.sh scripts/brand-bench/<yours>.mts <scratch>/out.png [args]` renders a contact sheet; open the PNG with Read.
  See `scripts/brand-bench/type.mts` for the shape of a bench module. Iterate until a demanding art director would sign it. Keep sheets under
  about 1600px wide so you can see them.
- Pure TypeScript: no DOM, React, network or `Math.random` (use `rng`). Deterministic. No `any` leaks in exported types.
- Never copy a real brand's logo, layout or line. If something comes out looking like a famous mark, change it.
- Do not touch core/ (report a needed change instead; a genuine bug you may fix, minimally, and say so), other departments' files, git, or package.json.
- Write unit tests beside your code in `src/features/brand-director/__tests__/<dept>.test.ts` (Vitest; run with
  `npx vitest run --project unit <file>`; jsdom — load fonts through `setFontSource` reading public/brand-fonts with fs).
- File header comments say WHY the module is shaped as it is, briefly. Plain English in every user-facing string: no jargon, no hype words.
- Final message: what you built, the exact exports, known weak spots, ≤ 20 lines.
