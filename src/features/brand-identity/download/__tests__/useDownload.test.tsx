/**
 * What the user is told.
 *
 * The download functions return reports; these hooks are where a report becomes
 * a sentence on the screen. The middle case is the one that matters — a short
 * delivery must read as a warning that names what is missing, and the old
 * export could not say even that it had finished.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { BundleReport } from '../bundleParts';
import { announceBundle, describeSkips, useBundleDownload, useFileDownload } from '../useDownload';

const toast = vi.hoisted(() => ({ success: vi.fn(), warning: vi.fn(), error: vi.fn() }));
vi.mock('sonner', () => ({ toast }));

const report = (over: Partial<BundleReport> = {}): BundleReport => ({
  fileName: 'meridian-brand-identity.zip',
  written: ['README.txt', 'brand.json', 'logos/primary.svg'],
  skipped: [],
  ...over,
});

beforeEach(() => {
  toast.success.mockReset();
  toast.warning.mockReset();
  toast.error.mockReset();
});
afterEach(cleanup);

describe('announceBundle', () => {
  it('says a complete bundle is complete, and how big it was', () => {
    announceBundle('brand identity', report());
    expect(toast.success).toHaveBeenCalledWith('Brand identity downloaded', { description: '3 files' });
    expect(toast.warning).not.toHaveBeenCalled();
  });

  it('warns — never congratulates — when something is missing', () => {
    announceBundle(
      'brand identity',
      report({ skipped: [{ label: 'Primary logo', reason: 'unreachable' }] }),
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.warning).toHaveBeenCalledTimes(1);
    const [title, opts] = toast.warning.mock.calls[0];
    expect(title).toBe('Brand identity downloaded — 1 item missing');
    expect(opts.description).toBe('Primary logo — could not be downloaded');
  });

  it('reports an empty result as a failure, not a download', () => {
    announceBundle(
      'logos',
      report({ written: [], skipped: [{ label: 'Primary logo', reason: 'unreachable' }] }),
    );
    expect(toast.error).toHaveBeenCalledWith('Couldn’t download the logos', {
      description: 'Primary logo — could not be downloaded',
    });
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('names the first few missing items and counts the rest', () => {
    const skipped = Array.from({ length: 6 }, (_, i) => ({ label: `photo-${i + 1}.jpg`, reason: 'unreachable' as const }));
    const text = describeSkips(skipped);
    expect(text).toContain('photo-1.jpg');
    expect(text).toContain('photo-3.jpg');
    expect(text).not.toContain('photo-4.jpg');
    expect(text).toContain('and 3 more');
  });

  it('explains a typeface that has no files anywhere', () => {
    expect(describeSkips([{ label: 'Helvetica Neue font files', reason: 'unavailable' }])).toBe(
      'Helvetica Neue font files — no files to include — not uploaded, and not on Google Fonts',
    );
  });
});

function BundleButton({ build }: { build: Parameters<typeof useBundleDownload>[1] }) {
  const { busy, progress, start } = useBundleDownload('brand identity', build);
  return (
    <button type="button" onClick={start} disabled={busy}>
      {busy ? `Preparing… ${progress ?? 0}%` : 'Download'}
    </button>
  );
}

describe('useBundleDownload', () => {
  it('shows progress while it runs and returns to rest when done', async () => {
    let finish!: (r: BundleReport) => void;
    let progress!: (p: { done: number; total: number }) => void;
    const build = vi.fn((onProgress: typeof progress) => {
      progress = onProgress;
      return new Promise<BundleReport>((resolve) => {
        finish = resolve;
      });
    });
    render(<BundleButton build={build} />);

    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(screen.getByRole('button').textContent).toBe('Preparing… 0%'));
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true);

    act(() => progress({ done: 3, total: 8 }));
    expect(screen.getByRole('button').textContent).toBe('Preparing… 38%');

    await act(async () => finish(report()));
    await waitFor(() => expect(screen.getByRole('button').textContent).toBe('Download'));
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(false);
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  it('starts one export for two clicks in the same frame', async () => {
    let finish!: (r: BundleReport) => void;
    const build = vi.fn(
      () =>
        new Promise<BundleReport>((resolve) => {
          finish = resolve;
        }),
    );
    render(<BundleButton build={build} />);
    const button = screen.getByRole('button');

    // Both land before React has re-rendered the disabled state.
    act(() => {
      button.click();
      button.click();
    });
    expect(build).toHaveBeenCalledTimes(1);
    await act(async () => finish(report()));
  });

  it('turns a thrown error into a message and frees the button', async () => {
    const build = vi.fn(async () => {
      throw new Error('Out of memory');
    });
    render(<BundleButton build={build} />);
    fireEvent.click(screen.getByRole('button'));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Couldn’t download the brand identity', {
        description: 'Out of memory',
      }),
    );
    expect(screen.getByRole('button').textContent).toBe('Download');
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(false);
  });

  it('can be run again after it finishes', async () => {
    const build = vi.fn(async () => report());
    render(<BundleButton build={build} />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(build).toHaveBeenCalledTimes(2));
  });
});

function FileButton({ save }: { save: () => Promise<boolean> | boolean }) {
  const { busy, start } = useFileDownload('hero.jpg', save);
  return (
    <button type="button" onClick={start} disabled={busy}>
      grab
    </button>
  );
}

describe('useFileDownload', () => {
  it('stays quiet when the file was saved — the browser already said so', async () => {
    const save = vi.fn(async () => true);
    render(<FileButton save={save} />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(save).toHaveBeenCalled());
    await waitFor(() => expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(false));
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('says so when the file could not be read', async () => {
    render(<FileButton save={async () => false} />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
    expect(toast.error.mock.calls[0][0]).toBe('Couldn’t download hero.jpg');
  });

  it('says so when saving throws', async () => {
    render(
      <FileButton
        save={async () => {
          throw new Error('Blocked by the browser');
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Couldn’t download hero.jpg', {
        description: 'Blocked by the browser',
      }),
    );
  });
});
