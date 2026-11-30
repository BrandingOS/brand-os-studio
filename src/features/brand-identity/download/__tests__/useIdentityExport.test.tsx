/**
 * "Export brand", from a page that is not the Brand Identity page.
 *
 * The hook's whole job is to answer "export WHAT?" correctly. An editing
 * surface holds a brand it rendered a moment ago and has never loaded the
 * Library — so the hook must read the store for the brand as it is now, and
 * the Library for the material nobody handed it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import JSZip from 'jszip';
import type { Brand } from '@/shared/types/brand';
import { useBrandStore } from '@/shared/store/brandStore';
import { useIdentityExport } from '../useIdentityExport';
import { richBrand, world } from './fixtures';

const toast = vi.hoisted(() => ({ success: vi.fn(), warning: vi.fn(), error: vi.fn() }));
vi.mock('sonner', () => ({ toast }));

const library = vi.hoisted(() => ({
  listLibrary: vi.fn(),
  listFolders: vi.fn(),
}));
vi.mock('@/core', async (original) => ({
  ...(await original<typeof import('@/core')>()),
  useService: () => library,
}));

const photo = (id: string, name: string) => ({
  id,
  name,
  url: `https://cdn.test/${id}.jpg`,
  category: 'photo',
  type: 'image',
  deletedAt: null,
  archivedAt: null,
  metadata: { originalName: name },
});

const readJson = async (blob: Blob, path: string) =>
  JSON.parse(await (await JSZip.loadAsync(blob)).file(path)!.async('string'));

beforeEach(() => {
  Object.values(toast).forEach((t) => t.mockReset());
  library.listLibrary.mockReset().mockResolvedValue([photo('p1', 'hero.jpg')]);
  library.listFolders.mockReset().mockResolvedValue([]);
  useBrandStore.setState({ current: undefined, list: [] } as never);
});
afterEach(cleanup);

describe('useIdentityExport', () => {
  it('exports the Library’s photographs, which the caller never loaded', async () => {
    const w = world();
    const { result } = renderHook(() => useIdentityExport(richBrand(), w));

    act(() => result.current.start());
    await waitFor(() => expect(w.saved).toHaveLength(1));

    expect(library.listLibrary).toHaveBeenCalledWith('b2', {});
    const zip = await JSZip.loadAsync(w.saved[0].blob);
    expect(zip.file('photography/hero.jpg')).not.toBeNull();
    expect(toast.success).toHaveBeenCalledWith('Brand identity downloaded', expect.anything());
  });

  it('exports the brand the STORE holds, not the copy it was rendered with', async () => {
    // The page rendered with yellow. A save has since landed: it is now blue.
    const rendered = richBrand();
    const saved = richBrand({ primaryColor: '#0044FF' });
    (saved as unknown as { identity: { colors: { primary: { hex: string } } } }).identity.colors.primary.hex = '#0044FF';
    useBrandStore.setState({ current: saved, list: [saved] } as never);

    const w = world();
    const { result } = renderHook(() => useIdentityExport(rendered, w));
    act(() => result.current.start());
    await waitFor(() => expect(w.saved).toHaveLength(1));

    const json = await readJson(w.saved[0].blob, 'brand.json');
    expect(json.colours[0]).toMatchObject({ role: 'Primary', hex: '#0044FF' });
  });

  it('falls back to the brand it was given when the store does not hold it', async () => {
    // A seed brand resolved synchronously, before the store has loaded it.
    const w = world();
    const { result } = renderHook(() => useIdentityExport(richBrand(), w));
    act(() => result.current.start());
    await waitFor(() => expect(w.saved).toHaveLength(1));
    expect((await readJson(w.saved[0].blob, 'brand.json')).colours[0].hex).toBe('#FFCC00');
  });

  it('still exports the brand when the Library cannot be read', async () => {
    library.listLibrary.mockRejectedValue(new Error('offline'));
    const w = world();
    const { result } = renderHook(() => useIdentityExport(richBrand(), w));
    act(() => result.current.start());
    await waitFor(() => expect(w.saved).toHaveLength(1));

    const zip = await JSZip.loadAsync(w.saved[0].blob);
    expect(zip.file('logos/primary.svg')).not.toBeNull();
    expect(Object.keys(zip.files).some((p) => p.startsWith('photography/'))).toBe(false);
  });

  it('reports progress while it runs and comes back to rest', async () => {
    const w = world();
    const { result } = renderHook(() => useIdentityExport(richBrand(), w));
    expect(result.current).toMatchObject({ busy: false, progress: null, available: true });

    act(() => result.current.start());
    await waitFor(() => expect(result.current.busy).toBe(true));
    expect(result.current.progress).toEqual(expect.any(Number));

    await waitFor(() => expect(result.current.busy).toBe(false));
    expect(result.current.progress).toBeNull();
  });

  it('says there is nothing to export rather than saving an empty zip', async () => {
    const w = world();
    const { result } = renderHook(() => useIdentityExport(undefined as unknown as Brand, w));
    expect(result.current.available).toBe(false);

    act(() => result.current.start());
    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
    expect(toast.error.mock.calls[0][1].description).toBe('This brand is not ready to export yet.');
    expect(w.saved).toEqual([]);
  });
});
