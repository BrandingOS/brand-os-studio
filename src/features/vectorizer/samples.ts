/**
 * Logos to try the machine on without hunting for files — drawn here, so each
 * is a real antialiased PNG with known inks, like an export from a design tool.
 */

function draw(name: string, width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  paint(ctx);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(new File([blob], name, { type: 'image/png' })) : reject(new Error('toBlob'))), 'image/png'),
  );
}

export function sampleLogos(): Promise<File[]> {
  return Promise.all([
    // A mark beside a wordmark, transparent ground, two inks.
    draw('sample-lockup.png', 520, 200, (ctx) => {
      ctx.fillStyle = '#e5484d';
      ctx.beginPath();
      ctx.arc(100, 100, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.moveTo(72, 140);
      ctx.lineTo(100, 52);
      ctx.lineTo(128, 140);
      ctx.closePath();
      ctx.fill();
      ctx.font = '700 84px Helvetica, Arial, sans-serif';
      ctx.fillText('Acme', 196, 130);
    }),
    // One ink on a white card: a ring, a rounded square, a dot.
    draw('sample-badge.png', 360, 360, (ctx) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 360, 360);
      ctx.strokeStyle = '#0b5fff';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(180, 180, 140, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#0b5fff';
      ctx.beginPath();
      ctx.roundRect(120, 120, 120, 120, 24);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(180, 70, 12, 0, Math.PI * 2);
      ctx.fill();
    }),
    // Three inks, overlapping shapes, a thin stroke and an acute point.
    draw('sample-geometric.png', 400, 300, (ctx) => {
      ctx.fillStyle = '#ffb224';
      ctx.beginPath();
      ctx.moveTo(40, 260);
      ctx.lineTo(200, 30);
      ctx.lineTo(360, 260);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#12a594';
      ctx.beginPath();
      ctx.ellipse(200, 190, 110, 58, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(60, 280);
      ctx.bezierCurveTo(140, 200, 260, 320, 340, 240);
      ctx.stroke();
    }),
  ]);
}
