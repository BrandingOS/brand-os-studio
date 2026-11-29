/**
 * "Is this outline made of clean things?" — measured on the path itself.
 *
 * The regression these guard against is specific: an outline drawn as a run
 * of tiny straight segments. It can match the pixels very well and still be
 * wrong — it is what a rough, jagged edge looks like once the SVG is enlarged.
 */
export interface PathShape {
  lines: number;
  curves: number;
  /** The longest run of consecutive straight segments under 3 px each. */
  longestShortLineRun: number;
}

export function pathShape(svg: string): PathShape {
  let lines = 0;
  let curves = 0;
  let longest = 0;
  for (const d of svg.match(/\sd="([^"]*)"/g) ?? []) {
    let run = 0;
    let cur = [0, 0];
    for (const cmd of d.match(/[MLCZ][^MLCZ]*/g) ?? []) {
      const n = (cmd.slice(1).match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
      const end = n.length >= 2 ? [n[n.length - 2], n[n.length - 1]] : cur;
      if (cmd[0] === 'L') {
        lines++;
        run = Math.hypot(end[0] - cur[0], end[1] - cur[1]) < 3 ? run + 1 : 0;
        if (run > longest) longest = run;
      } else {
        if (cmd[0] === 'C') curves++;
        run = 0;
      }
      cur = end;
    }
  }
  return { lines, curves, longestShortLineRun: longest };
}
