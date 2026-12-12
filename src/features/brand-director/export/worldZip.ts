/**
 * The files an owner can hand to a printer, a developer or a sign maker.
 *
 *   logo/          four cuts × colour, ink and white, SVG + PNG
 *   symbol/        the app icon / profile picture
 *   applications/  every scene, SVG + PNG
 *   <name>-brand.pdf   the same case study, one page each
 *   brand.json · colours.css · brand.md · fonts.md
 *
 * Built from the world alone, so it is what was on screen.
 */
import { latinize } from '@/shared/brand/latinize';
import { rgb } from 'culori';
import { facesOf } from '../brain/type';
import { contrast } from '../core/color';
import { box, p as path, svgDoc, at } from '../core/svg';
import { hasArabic, loadFaces } from '../core/typeset';
import type { World } from '../core/types';
import { drawScene, sceneMeta } from '../scenes';
import { LOGO_CUTS, logoSvg } from './logoFiles';
import { sceneJpeg, svgPng } from './raster';

const ROLES = ['brand', 'second', 'accent', 'paper', 'ink'] as const;
/** Letters of any script survive; only what a filesystem refuses is dropped. */
export const fileName = (s: string): string => latinize(s).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'brand';

export function iconSvg(world: World): string {
  const c = world.palette.couples[0];
  const k = 620 / Math.max(world.mark.width, world.mark.height);
  return svgDoc(1024, 1024, box(0, 0, 1024, 1024, c.bg) + at(path(world.mark.small ?? world.mark.d, contrast(c.hi, c.bg) >= 3 ? c.hi : c.fg), 512 - 50 * k, 512 - 50 * k, k));
}

export function brandMarkdown(w: World): string {
  const p = w.palette, rows = (xs: string[]) => xs.map((x) => `- ${x}`).join('\n');
  return `# ${w.brief.name}

${w.voice.tagline}

## The idea: ${w.idea.title}

${w.idea.line}

${w.mark.idea}

${rows(w.why)}

- **Logo:** ${w.idea.levels.mark}
- **Graphics:** ${w.device.rule}
- **Layout:** ${w.idea.levels.layout}
- **Colour and type:** ${w.idea.levels.look}
- **Words:** ${w.idea.levels.voice}

## Colour

| Colour | Hex | Share of a layout |
|---|---|---|
${ROLES.map((r) => `| ${p.names[r]} | ${p[r].toUpperCase()} | ${p.ratio[r]}% |`).join('\n')}

Pairs that always read: ${p.couples.map((c) => `${c.fg.toUpperCase()} on ${c.bg.toUpperCase()}`).join(', ')}.

## Type

- Headlines: ${w.type.display.family} ${w.type.display.weight}
- Text: ${w.type.text.family}
- Labels: ${w.type.label.family} ${w.type.label.weight}

## How it talks

${rows(w.voice.headlines)}

Do:
${rows(w.voice.doList)}

Don’t:
${rows(w.voice.dontList)}

---
The name and symbol have not been checked against registered trademarks.
`;
}

const css = (w: World) => `:root {\n${ROLES.map((r) => `  --${fileName(w.brief.name)}-${r}: ${w.palette[r]}; /* ${w.palette.names[r]} */`).join('\n')}\n}\n`;
const channels = (hex: string) => {
  const c = rgb(hex);
  return c ? [c.r, c.g, c.b].map((v) => Math.round(v * 255)) : [0, 0, 0];
};

export interface WorldZip { blob: Blob; name: string; skipped: string[] }

export async function buildWorldZip(world: World, onProgress?: (done: number, total: number, label: string) => void): Promise<WorldZip> {
  await loadFaces(facesOf(world.type), hasArabic(world.brief.name));
  const [{ default: JSZip }, { default: JsPDF }] = await Promise.all([import('jszip'), import('jspdf')]);
  const zip = new JSZip();
  const base = fileName(world.brief.name);
  const root = zip.folder(`${base}-brand`);
  if (!root) throw new Error('zip');
  const scenes = sceneMeta(world);
  const p = world.palette;
  const inks = [['colour', contrast(p.brand, p.paper) >= 3 ? p.brand : p.ink], ['dark', p.ink], ['white', '#ffffff']] as const;
  const total = LOGO_CUTS.length * inks.length + 1 + scenes.length + 1;
  const skipped: string[] = [];
  let done = 0;
  const step = async (label: string, fn: () => Promise<void>) => {
    onProgress?.(done, total, label);
    try {
      await fn();
    } catch (err) {
      console.warn('[brand-director] left out of the zip', label, err);
      skipped.push(label.toLowerCase());
    }
    done++;
    onProgress?.(done, total, label);
    await new Promise((r) => setTimeout(r, 0));
  };
  const put = (name: string, data: Blob | string) => root.file(name, data, typeof data !== 'string' && /png|pdf|jpe?g/.test(data.type) ? { compression: 'STORE' } : undefined);

  for (const cut of LOGO_CUTS) {
    for (const [ink, hex] of inks) {
      await step(`Logo, ${cut}, ${ink}`, async () => {
        const { svg } = logoSvg(world, cut, hex);
        put(`logo/svg/${base}-${cut}-${ink}.svg`, svg);
        put(`logo/png/${base}-${cut}-${ink}.png`, await svgPng(svg, 2000));
      });
    }
  }
  await step('App icon', async () => {
    const svg = iconSvg(world);
    put(`icon/${base}-icon.svg`, svg);
    for (const size of [1024, 512, 180, 32]) put(`icon/${base}-icon-${size}.png`, await svgPng(svg, size));
  });

  let pdf: InstanceType<typeof JsPDF> | null = null;
  for (const [i, m] of scenes.entries()) {
    await step(m.title, async () => {
      const { svg } = drawScene(world, m.id);
      const n = `applications/${String(i + 1).padStart(2, '0')}-${fileName(m.title)}`;
      put(`${n}.svg`, svg);
      put(`${n}.png`, await svgPng(svg, 2400));
      const jpg = await sceneJpeg(svg, 2000);
      const size: [number, number] = [jpg.width / 2, jpg.height / 2];
      const way = size[0] >= size[1] ? 'landscape' : 'portrait';
      if (!pdf) pdf = new JsPDF({ unit: 'pt', format: size, orientation: way, compress: true });
      else pdf.addPage(size, way);
      pdf.addImage(jpg.url, 'JPEG', 0, 0, size[0], size[1]);
    });
  }
  await step('Brand notes', async () => {
    if (pdf) put(`${base}-brand.pdf`, pdf.output('blob'));
    put('brand.md', brandMarkdown(world));
    put('colours.css', css(world));
    put('brand.json', JSON.stringify({
      name: world.brief.name, tagline: world.voice.tagline, idea: world.idea, colours: ROLES.map((r) => ({ role: r, name: p.names[r], hex: p[r], rgb: channels(p[r]), share: p.ratio[r] })), type: world.type, voice: world.voice, device: world.device,
    }, null, 2));
    const families = [...new Set(facesOf(world.type).map((f) => f.family))];
    put('fonts.md', `# Fonts\n\nAll free to use, including commercially. Install them from Google Fonts:\n\n${families.map((f) => `- ${f}: https://fonts.google.com/specimen/${f.replace(/ /g, '+')}`).join('\n')}\n`);
  });
  return { blob: await zip.generateAsync({ type: 'blob' }), name: `${base}-brand.zip`, skipped };
}

export function saveFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
