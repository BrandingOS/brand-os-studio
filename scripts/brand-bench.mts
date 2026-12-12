/**
 * The bench: run the Brand Director headlessly and LOOK at what it makes.
 *   npx vite-node --config scripts/brand-bench.vite.mjs scripts/brand-bench.mts <module> <out.png> [args…]
 * <module> default-exports `(args) => Promise<{ cells: {svg, label}[], cols, cell: [w,h], bg? }>`.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { setFontSource } from '../src/features/brand-director/core/typeset';

setFontSource(async (f) => {
  const b = await readFile(path.resolve('public/brand-fonts', f));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
});
const argv = process.argv.slice(2).filter((a) => !/brand-bench\.(mts|vite\.mjs)$|^--config$/.test(a));
const [mod, out, ...args] = argv;
const t0 = Date.now();
const make = (await import(/* @vite-ignore */ path.resolve(mod))).default;
const { cells, cols, cell: [w, h], bg = '#ffffff' } = await make(args);
const html = `<body style="margin:0;background:#e9e7e3;font:11px system-ui"><div style="display:grid;grid-template-columns:repeat(${cols},${w}px);gap:10px;padding:10px;width:max-content">${cells
  .map((c: { svg: string; label: string }) => `<div><div style="width:${w}px;height:${h}px;background:${bg};display:flex;align-items:center;justify-content:center;overflow:hidden">${c.svg.replace('<svg ', '<svg style="max-width:100%;max-height:100%" ')}</div><div style="padding:3px 0;color:#333;width:${w}px;overflow:hidden">${c.label}</div></div>`)
  .join('')}</div></body>`;
const b = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
const page = await b.newPage({ deviceScaleFactor: 1 });
await page.setContent(html);
const [sw, sh] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
// Size the viewport to the sheet: `fullPage` tiles the first screen on tall sheets in Chrome.
await page.setViewportSize({ width: Math.max(400, sw), height: sh });
await page.waitForTimeout(250);
await page.screenshot({ path: out });
await b.close();
console.log(`${cells.length} cells → ${out} (${Date.now() - t0}ms)`);
process.exit(0);
