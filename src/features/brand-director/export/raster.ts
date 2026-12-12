/** Scenes as pictures. The SVG is self-contained, so an `<img>` draws it whole. */
import { canvasToBlob } from '@/shared/utils/canvasBlob';

async function paint(svg: string, longEdge: number, ground: string | null): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = longEdge / Math.max(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('no canvas');
    if (ground) {
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function svgPng(svg: string, longEdge: number): Promise<Blob> {
  const blob = await canvasToBlob(await paint(svg, longEdge, null), 'image/png');
  if (!blob) throw new Error('PNG could not be made');
  return blob;
}

/** A data url, because that is what the Library stores. */
export async function sceneJpeg(svg: string, longEdge: number): Promise<{ url: string; size: number; width: number; height: number }> {
  const c = await paint(svg, longEdge, '#ffffff');
  const url = c.toDataURL('image/jpeg', 0.86);
  if (!url.startsWith('data:image/jpeg')) throw new Error('JPEG could not be made');
  return { url, size: Math.round((url.length - 23) * 0.75), width: c.width, height: c.height };
}
