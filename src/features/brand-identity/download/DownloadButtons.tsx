/**
 * The download pill, wired to a real outcome.
 *
 * `DownloadPill` is the look; these are the two behaviours it can have. Kept
 * beside the download code rather than in `primitives` because they know about
 * reports and toasts, and a primitive should know about neither.
 *
 * They are components, not just hooks, because most pills on the page are
 * rendered inside a `.map()` — one per logo, one per typeface — where a hook
 * cannot be called.
 */
import type { ReactNode } from 'react';
import { DownloadPill } from '../components/primitives';
import type { BundleReport } from './bundleParts';
import type { BundleProgress } from './identityBundle';
import { useBundleDownload, useFileDownload } from './useDownload';

/** A pill that saves a zip, and says what was in it. */
export function BundlePill({
  what,
  build,
  ghost,
  showProgress,
  children,
}: {
  /** The thing being downloaded, in lower case: "brand identity", "logos". */
  what: string;
  build: (onProgress: (p: BundleProgress) => void) => Promise<BundleReport>;
  ghost?: boolean;
  /** Show a percentage while it runs. Only for builds that report one. */
  showProgress?: boolean;
  children: ReactNode;
}) {
  const { busy, progress, start } = useBundleDownload(what, build);
  return (
    <DownloadPill onClick={start} ghost={ghost} busy={busy}>
      {busy ? (showProgress ? `Preparing… ${progress ?? 0}%` : 'Preparing…') : children}
    </DownloadPill>
  );
}

/** A pill that saves one file, and says so only when it could not. */
export function FilePill({
  what,
  save,
  ghost,
  children,
}: {
  /** The file, as the error should name it: "the Primary logo". */
  what: string;
  save: () => Promise<boolean> | boolean;
  ghost?: boolean;
  children: ReactNode;
}) {
  const { busy, start } = useFileDownload(what, save);
  return (
    <DownloadPill onClick={start} ghost={ghost} busy={busy}>
      {busy ? 'Preparing…' : children}
    </DownloadPill>
  );
}
