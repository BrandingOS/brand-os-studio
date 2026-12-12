#!/usr/bin/env node
/**
 * Downloads the Brand Director's typefaces (SIL OFL / Apache, via Fontsource)
 * into public/brand-fonts/, and writes the manifest the engine reads.
 * Self-hosted so a brand can be invented offline and never changes because a
 * CDN re-cut a font. Re-run only to add a family: node scripts/fetch-brand-fonts.mjs
 */
import { mkdir, writeFile, access } from 'node:fs/promises';

const FONTS = {
  'Fraunces': [600, 900], 'Newsreader': [500], 'Instrument Serif': [400], 'Young Serif': [400], 'Gloock': [400], 'DM Serif Display': [400],
  'Bodoni Moda': [600], 'Playfair Display': [700], 'Cormorant Garamond': [600], 'Italiana': [400], 'Abril Fatface': [400],
  'Anton': [400], 'Big Shoulders Display': [800], 'Barlow Condensed': [700], 'League Gothic': [400], 'Sofia Sans Extra Condensed': [800],
  'Bricolage Grotesque': [600, 800], 'Rubik': [800], 'Unbounded': [700], 'Fredoka': [600], 'Lilita One': [400], 'Bowlby One': [400],
  'Caprasimo': [400], 'Bagel Fat One': [400], 'Gabarito': [800], 'Shrikhand': [400], 'Baloo 2': [700], 'Nunito': [800], 'Calistoga': [400],
  'Syne': [700, 800], 'Familjen Grotesk': [600], 'Krona One': [400], 'Syncopate': [700], 'Dela Gothic One': [400],
  'Hanken Grotesk': [400, 600, 800], 'Schibsted Grotesk': [400, 600, 700], 'Instrument Sans': [400, 600], 'Figtree': [400, 600, 800],
  'Geist': [400, 600], 'Plus Jakarta Sans': [400, 600, 700], 'Outfit': [400, 600], 'Red Hat Display': [800], 'Funnel Display': [700],
  'Host Grotesk': [400, 600], 'DM Sans': [400, 600], 'Onest': [400, 600, 700],
  'DM Mono': [400], 'JetBrains Mono': [500], 'Geist Mono': [500], 'Space Mono': [700],
  'Zilla Slab': [700], 'Besley': [700], 'Alfa Slab One': [400], 'Rokkitt': [700],
  'Yellowtail': [400], 'Caveat': [600], 'Big Shoulders Stencil Display': [800], 'Saira Stencil One': [400],
};
const ARABIC = { 'Cairo': [400, 800], 'Alexandria': [400, 700], 'Readex Pro': [400, 700], 'El Messiri': [700], 'Rubik': [800], 'Lalezar': [400], 'Tajawal': [400, 800] };

const out = new URL('../public/brand-fonts/', import.meta.url);
await mkdir(out, { recursive: true });
const manifest = {};
const missing = [];
async function grab(family, weight, subset) {
  const id = family.toLowerCase().replace(/\s+/g, '-');
  const file = `${id}-${subset}-${weight}.ttf`;
  const url = `https://cdn.jsdelivr.net/fontsource/fonts/${id}@latest/${subset}-${weight}-normal.ttf`;
  const target = new URL(file, out);
  try { await access(target); } catch {
    const r = await fetch(url);
    if (!r.ok) { missing.push(`${family} ${weight} ${subset}`); return; }
    await writeFile(target, Buffer.from(await r.arrayBuffer()));
  }
  ((manifest[family] ??= {})[subset] ??= {})[weight] = file;
}
const jobs = [
  ...Object.entries(FONTS).flatMap(([f, w]) => w.map((x) => [f, x, 'latin'])),
  ...Object.entries(ARABIC).flatMap(([f, w]) => w.flatMap((x) => [[f, x, 'arabic'], [f, x, 'latin']])),
];
for (let i = 0; i < jobs.length; i += 8) await Promise.all(jobs.slice(i, i + 8).map((j) => grab(...j)));
const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(new URL('../src/features/brand-director/core/fontManifest.json', import.meta.url), JSON.stringify(sorted, null, 1) + '\n');
await writeFile(new URL('README.md', out), `# Brand Director typefaces\n\nUnmodified files from Fontsource (Google Fonts), self-hosted. Each family is licensed under the SIL Open Font\nLicense 1.1 or the Apache License 2.0; see https://fonts.google.com/specimen/<Family>. Written by\n\`scripts/fetch-brand-fonts.mjs\` — do not edit by hand.\n`);
console.log(Object.keys(sorted).length, 'families;', jobs.length, 'files; missing:', missing);
