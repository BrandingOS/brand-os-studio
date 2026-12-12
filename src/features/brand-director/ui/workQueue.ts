/**
 * Drawing happens on the main thread (the geometry kernel and the glyph
 * outlines live there), so it is taken in turns: one scene, then a paint.
 * Work for something that scrolled away is dropped instead of drawn.
 */
type Job = { run: () => void; alive: () => boolean; priority: number };
const jobs: Job[] = [];
let busy = false;

function next() {
  jobs.sort((a, b) => b.priority - a.priority);
  let job = jobs.shift();
  while (job && !job.alive()) job = jobs.shift();
  if (!job) {
    busy = false;
    return;
  }
  try {
    job.run();
  } catch (err) {
    console.warn('[brand-director] drawing failed', err);
  }
  setTimeout(next, 0);
}

/** Returns a cancel. */
export function queueWork(run: () => void, priority = 0): () => void {
  let alive = true;
  jobs.push({ run, alive: () => alive, priority });
  if (!busy) {
    busy = true;
    setTimeout(next, 0);
  }
  return () => {
    alive = false;
  };
}
