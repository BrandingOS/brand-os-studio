/**
 * Setup — "Export brand".
 *
 * This button existed before and did nothing: it had no `onClick`. It was
 * replaced by a link, and exporting moved out of the page where a brand is
 * actually built. It is back, and these tests are about the three ways a button
 * like it goes wrong: being there when it cannot work, looking idle while it is
 * working, and — the one specific to this page — exporting the brand as it was
 * BEFORE the edit the user just made.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SetupPage } from '../SetupPage';
import { mockBrand, type MockBrand } from '../data/mockBrand';

type ExportProp = NonNullable<Parameters<typeof SetupPage>[0]>['exportBrand'];

function mount(props: { exportBrand?: ExportProp; onPersist?: (b: MockBrand) => void | Promise<void> } = {}) {
  return render(
    <MemoryRouter initialEntries={['/b/acme/setup']}>
      <SetupPage initialBrand={{ ...mockBrand, name: 'Acme Co' }} brandId="b1" {...props} />
    </MemoryRouter>,
  );
}

const idle = (start = vi.fn()): ExportProp => ({ busy: false, progress: null, start });
const exportButton = () => screen.queryByRole('button', { name: /export brand|exporting/i }) as HTMLButtonElement | null;

afterEach(cleanup);

describe('Setup — Export brand', () => {
  it('is not rendered when there is nothing that could export', () => {
    // The brandless `/setup` mount. A button that cannot act is the old bug.
    mount();
    expect(exportButton()).toBeNull();
  });

  it('starts the export when pressed', async () => {
    const start = vi.fn();
    mount({ exportBrand: idle(start) });
    fireEvent.click(exportButton()!);
    await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
  });

  it('sits beside Brand Identity, not instead of it', () => {
    mount({ exportBrand: idle() });
    expect(exportButton()).not.toBeNull();
    expect(screen.getByRole('button', { name: /brand identity/i })).toBeTruthy();
  });

  it('shows the progress and refuses a second press while exporting', () => {
    const start = vi.fn();
    mount({ exportBrand: { busy: true, progress: 42, start } });
    const button = exportButton()!;
    expect(button.textContent).toBe('Exporting… 42%');
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    fireEvent.click(button);
    expect(start).not.toHaveBeenCalled();
  });

  it('draws the progress on its own outline while exporting', () => {
    mount({ exportBrand: { busy: true, progress: 30, step: 10, start: vi.fn() } });
    const outline = exportButton()!.querySelector('[data-testid="export-progress-outline"]');
    expect(outline).not.toBeNull();
    expect(Number(outline!.getAttribute('data-progress'))).toBe(30);
  });

  it('has no outline at rest', () => {
    mount({ exportBrand: idle() });
    expect(exportButton()!.querySelector('[data-testid="export-progress-outline"]')).toBeNull();
  });

  it('keeps the number moving between file reports, short of the next file', async () => {
    mount({ exportBrand: { busy: true, progress: 30, step: 10, start: vi.fn() } });
    const percent = () => Number(/(\d+)%/.exec(exportButton()!.textContent ?? '')![1]);
    await waitFor(() => expect(percent()).toBeGreaterThan(30), { timeout: 2_000 });
    expect(percent()).toBeLessThan(40);
  });

  it('keeps one width from rest, through every number, to 100 and back', async () => {
    const start = vi.fn();
    const at = (progress: number | null) =>
      progress === null ? idle(start) : { busy: true, progress, step: 1, start };
    const { rerender } = mount({ exportBrand: at(null) });
    // The pill is set in a webfont. Measured before it arrives, the first
    // widths are the fallback face's and the later ones the real one's — a
    // change of typeface, which is not the change this test is about.
    await document.fonts.load('500 12.5px Inter', 'Exporting… 100%');
    await document.fonts.ready;
    const widths: number[] = [];
    const measure = () => widths.push(exportButton()!.getBoundingClientRect().width);
    measure();
    for (const p of [0, 9, 10, 42, 99, 100]) {
      rerender(
        <MemoryRouter initialEntries={['/b/acme/setup']}>
          <SetupPage initialBrand={{ ...mockBrand, name: 'Acme Co' }} brandId="b1" exportBrand={at(p)} />
        </MemoryRouter>,
      );
      await waitFor(() => expect(exportButton()!.textContent).toContain(`${p}%`));
      measure();
    }
    expect(new Set(widths.map((w) => Math.round(w))).size).toBe(1);
  });

  it('saves an edit that is still waiting before it exports', async () => {
    // Setup holds an edit for 400ms before storing it, and the export reads
    // the STORED brand. Delete a typeface, press Export at once: the edit must
    // be sent first — and finished — or the zip is of the brand as it used to be.
    const order: string[] = [];
    let releaseSave!: () => void;
    const onPersist = vi.fn((next: MockBrand) => {
      order.push(`save:${next.fonts.length}`);
      return new Promise<void>((resolve) => {
        releaseSave = () => {
          order.push('saved');
          resolve();
        };
      });
    });
    const start = vi.fn(() => order.push('export'));
    mount({ exportBrand: idle(start), onPersist });

    const fontsBefore = mockBrand.fonts.length;
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete font' })[0]);
    // Immediately — well inside the 400ms window.
    fireEvent.click(exportButton()!);

    await waitFor(() => expect(onPersist).toHaveBeenCalledTimes(1));
    expect(onPersist.mock.calls[0][0].fonts).toHaveLength(fontsBefore - 1);
    // The export waits for the save to land.
    expect(start).not.toHaveBeenCalled();

    releaseSave();
    await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
    expect(order).toEqual([`save:${fontsBefore - 1}`, 'saved', 'export']);

    // …and the debounced save does not fire a second time for the same edit.
    await new Promise((r) => setTimeout(r, 600));
    expect(onPersist).toHaveBeenCalledTimes(1);
  });

  it('exports straight away when nothing is waiting to be saved', async () => {
    const onPersist = vi.fn();
    const start = vi.fn();
    mount({ exportBrand: idle(start), onPersist });
    fireEvent.click(exportButton()!);
    await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
    expect(onPersist).not.toHaveBeenCalled();
  });
});
