/**
 * Smoke tests for the Toolbar editor (/_dev/toolbar-editor).
 *
 * One mini editor with every toolbar working for real. These pin that the
 * page mounts pre-seeded with one block per toolbar family, that selecting
 * a block raises ITS OWN toolbar (chart / card / text), and that the
 * Insert menu genuinely adds a block.
 */
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { page } from '@vitest/browser/context';
import { MemoryRouter } from 'react-router-dom';
import DevToolbarEditorPage from './toolbar-editor';

function mount() {
  return render(
    <MemoryRouter initialEntries={['/_dev/toolbar-editor']}>
      <DevToolbarEditorPage />
    </MemoryRouter>,
  );
}

const blocks = () => document.querySelectorAll<HTMLElement>('[data-sandbox-block]');

beforeEach(async () => {
  cleanup();
  await page.viewport(1440, 900);
});

afterEach(async () => {
  await page.viewport(414, 896);
});

describe('toolbar editor', () => {
  it('mounts the canvas pre-seeded with one block per toolbar family', () => {
    mount();
    expect(screen.getByText('Toolbar editor')).toBeTruthy();
    const canvas = document.querySelector('[data-canvas-sandbox]')!;
    expect(canvas).toBeTruthy();
    // Text + chart ride sandbox blocks; the card AND the image (its own
    // ImageBlock, with handles + crop) float free.
    expect(blocks().length).toBe(2);
    expect(canvas.querySelector('[data-element="column-chart"]')).toBeTruthy();
    expect(canvas.querySelector('[data-card="vertical"]')).toBeTruthy();
    expect(canvas.querySelector('[data-image-block-img]')).toBeTruthy();
    // The insert bar is there (aria-expanded separates it from any text).
    expect(screen.getByRole('button', { name: 'Insert', expanded: false })).toBeTruthy();
  });

  it('selecting a block raises its own toolbar — chart, card, text', async () => {
    mount();
    const canvas = document.querySelector('[data-canvas-sandbox]') as HTMLElement;

    // The chart block → ChartToolbar.
    const chartBlock = canvas
      .querySelector('[data-element="column-chart"]')!
      .closest('[data-sandbox-block]') as HTMLElement;
    fireEvent.mouseDown(chartBlock);
    fireEvent.mouseUp(document);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Chart settings' })).toBeTruthy();
    });

    // The card → its OWN CardToolbar (the card manages itself — no
    // sandbox frame, no second bar).
    fireEvent.mouseDown(canvas.querySelector('[data-card="vertical"]')!);
    fireEvent.mouseUp(document);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Card size' })).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Chart settings' })).toBeNull();
    });

    // The text block → the text FloatingToolbar; the card bar LEAVES
    // (one toolbar at a time, whichever block was touched last).
    const textBlock = blocks()[0];
    fireEvent.mouseDown(textBlock);
    fireEvent.mouseUp(document);
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Card size' })).toBeNull();
      expect(screen.getByText('Medium')).toBeTruthy();
    });
  });

  it('dragging a bar rewrites its value — and never moves the block', async () => {
    mount();
    const canvas = document.querySelector('[data-canvas-sandbox]') as HTMLElement;
    const chartBlock = canvas
      .querySelector('[data-element="column-chart"]')!
      .closest('[data-sandbox-block]') as HTMLElement;
    const leftBefore = chartBlock.style.left;
    const bar = chartBlock.querySelectorAll<SVGPathElement>('.el-grow-y')[0];
    const d0 = bar.getAttribute('d');
    // Pull the first column UP: its value grows, its path morphs…
    fireEvent.mouseDown(bar, { clientX: 300, clientY: 400 });
    fireEvent.mouseMove(document, { clientX: 300, clientY: 330 });
    fireEvent.mouseUp(document);
    await waitFor(() => {
      expect(
        chartBlock.querySelectorAll<SVGPathElement>('.el-grow-y')[0].getAttribute('d'),
      ).not.toBe(d0);
    });
    // …the block did not MOVE — the shape's drag is the shape's alone…
    expect(chartBlock.style.left).toBe(leftBefore);
    // …but the press still SELECTED the chart and raised its toolbar.
    // Selection and moving are separate rules: the shape stops the
    // gesture from reaching the block's move, and cannot stop the
    // canvas's capture-phase selection.
    expect(chartBlock.dataset.selected).toBe('true');
    expect(screen.getByRole('button', { name: 'Chart settings' })).toBeTruthy();
  });

  it('a press ALWAYS swaps the toolbar — even on a block’s own live parts', async () => {
    mount();
    const canvas = document.querySelector('[data-canvas-sandbox]') as HTMLElement;
    const bar = () => canvas.querySelector<SVGPathElement>('.el-grow-y')!;
    const press = (el: Element) => {
      fireEvent.mouseDown(el);
      fireEvent.mouseUp(document);
    };
    const chartUp = () => !!screen.queryByRole('button', { name: 'Chart settings' });
    const cardUp = () => !!screen.queryByRole('button', { name: 'Card size' });
    const imageUp = () => !!screen.queryByText('Replace');

    // A chart BAR, a legend pill, an axis label — every live part of a
    // chart stops the press from bubbling so the block never moves. None
    // of them may leave the previous block's toolbar on screen.
    press(canvas.querySelector('[data-image-block]')!);
    await waitFor(() => expect(imageUp()).toBe(true));
    press(bar());
    await waitFor(() => {
      expect(chartUp()).toBe(true);
      expect(imageUp()).toBe(false);
    });
    press(canvas.querySelector('[data-chart-legend]')!);
    await waitFor(() => expect(chartUp()).toBe(true));

    // Card → chart → card → image → empty ground: one toolbar at a time,
    // always the block that was pressed last.
    press(canvas.querySelector('[data-card="vertical"]')!);
    await waitFor(() => {
      expect(cardUp()).toBe(true);
      expect(chartUp()).toBe(false);
    });
    press(bar());
    await waitFor(() => {
      expect(chartUp()).toBe(true);
      expect(cardUp()).toBe(false);
    });
    press(canvas.querySelector('[data-image-block]')!);
    await waitFor(() => {
      expect(imageUp()).toBe(true);
      expect(chartUp()).toBe(false);
    });
    press(canvas.firstElementChild!);
    await waitFor(() => {
      expect(imageUp()).toBe(false);
      expect(chartUp()).toBe(false);
      expect(cardUp()).toBe(false);
    });
  });

  it('the insert bar is chrome — pressing it keeps the selection', async () => {
    mount();
    const canvas = document.querySelector('[data-canvas-sandbox]') as HTMLElement;
    fireEvent.mouseDown(canvas.querySelector('.el-grow-y')!);
    fireEvent.mouseUp(document);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Chart settings' })).toBeTruthy();
    });
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Insert', expanded: false }));
    fireEvent.click(screen.getByRole('button', { name: 'Insert', expanded: false }));
    await waitFor(() => {
      expect(screen.getByRole('menu', { name: 'Insert menu' })).toBeTruthy();
    });
    expect(screen.getByRole('button', { name: 'Chart settings' })).toBeTruthy();
  });

  it('chart toolbar settings drive the sandbox chart for real', async () => {
    mount();
    const canvas = document.querySelector('[data-canvas-sandbox]') as HTMLElement;
    const chartBlock = canvas
      .querySelector('[data-element="column-chart"]')!
      .closest('[data-sandbox-block]') as HTMLElement;
    fireEvent.mouseDown(chartBlock);
    fireEvent.mouseUp(document);

    // Edit data → the REAL spreadsheet modal wired to THIS chart.
    fireEvent.click(await waitFor(() => screen.getByText('Edit data')));
    const cell = await waitFor(() => screen.getByLabelText('Row 1 Sales') as HTMLInputElement);
    expect(cell.value).toBe('40');
    fireEvent.change(cell, { target: { value: '95' } });
    fireEvent.click(screen.getByText('Save'));
    await waitFor(() => {
      expect(screen.queryByLabelText('Row 1 Sales')).toBeNull();
    });
    fireEvent.click(screen.getByText('Edit data'));
    await waitFor(() => {
      expect((screen.getByLabelText('Row 1 Sales') as HTMLInputElement).value).toBe('95');
    });
    fireEvent.click(screen.getByText('Cancel'));

    // Settings → General → Legend off: the pill leaves the chart.
    expect(chartBlock.querySelector('[data-chart-legend]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Chart settings' }));
    fireEvent.click(await waitFor(() => screen.getByRole('button', { name: 'General' })));
    fireEvent.click(await waitFor(() => screen.getByRole('switch', { name: 'Legend' })));
    await waitFor(() => {
      expect(chartBlock.querySelector('[data-chart-legend]')).toBeNull();
    });
    await waitFor(() => {
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('switch', { name: 'Legend' })).toBeNull();
    });

    // Expand ⤢ → fullscreen on the working ground; Escape closes.
    fireEvent.click(screen.getByLabelText('Expand chart'));
    await waitFor(() => {
      expect(document.querySelector('[data-chart-fullscreen]')).toBeTruthy();
    });
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(document.querySelector('[data-chart-fullscreen]')).toBeNull();
    });
  });

  it('the image block crops like the big editors — handles, zoom, pan, done', async () => {
    mount();
    const canvas = document.querySelector('[data-canvas-sandbox]') as HTMLElement;
    const block = canvas.querySelector('[data-image-block]') as HTMLElement;
    const img = () => block.querySelector('[data-image-block-img]') as HTMLImageElement;

    // Select → the image toolbar carries Crop, and the block arms all 8
    // handles — every one an invisible ZONE that still works; the
    // selection ring is the only visible chrome.
    fireEvent.mouseDown(block);
    fireEvent.mouseUp(document);
    await waitFor(() => {
      expect(screen.getByText('Crop')).toBeTruthy();
      expect(block.querySelectorAll('[data-image-handle]').length).toBe(8);
    });

    // Crop mode: the block's own Done/Cancel chrome replaces the toolbar.
    fireEvent.click(await waitFor(() => screen.getByText('Crop')));
    await waitFor(() => {
      expect(block.dataset.cropping).toBe('true');
      expect(screen.getByText('Done')).toBeTruthy();
      expect(screen.queryByText('Replace')).toBeNull();
    });

    // Zoom over the cover fit opens slack and shows the ghosted artwork…
    const zoom = screen.getByLabelText('Crop zoom') as HTMLInputElement;
    fireEvent.change(zoom, { target: { value: '2' } });
    await waitFor(() => {
      expect((screen.getByLabelText('Crop zoom') as HTMLInputElement).value).toBe('2');
      expect(block.querySelector('[data-image-block-ghost]')).toBeTruthy();
    });

    // …and dragging left-to-right pans the image INSIDE the selection.
    const left0 = img().style.left;
    fireEvent.mouseDown(block, { clientX: 400, clientY: 300 });
    fireEvent.mouseMove(document, { clientX: 460, clientY: 300 });
    fireEvent.mouseUp(document);
    await waitFor(() => {
      expect(img().style.left).not.toBe(left0);
    });

    // Done applies: the crop chrome leaves, the crop STAYS, the toolbar
    // returns.
    const panned = img().style.left;
    fireEvent.click(screen.getByText('Done'));
    await waitFor(() => {
      expect(block.dataset.cropping).toBeUndefined();
      expect(img().style.left).toBe(panned);
    });

    // Replace still opens the upload + brand-assets menu.
    fireEvent.click(await waitFor(() => screen.getByText('Replace')));
    await waitFor(() => {
      expect(screen.getByText('Upload from device')).toBeTruthy();
    });
    fireEvent.keyDown(document, { key: 'Escape' });
  });

  it('an edge handle crops the frame without moving the artwork', async () => {
    mount();
    const canvas = document.querySelector('[data-canvas-sandbox]') as HTMLElement;
    const block = canvas.querySelector('[data-image-block]') as HTMLElement;
    fireEvent.mouseDown(block);
    fireEvent.mouseUp(document);
    await waitFor(() => {
      expect(block.querySelectorAll('[data-image-handle]').length).toBe(8);
    });

    // Drag the EAST zone inward (invisible, still live): the frame narrows…
    const w0 = parseFloat(block.style.width);
    const east = block.querySelector('[data-image-handle="e"]') as HTMLElement;
    fireEvent.mouseDown(east, { clientX: 500, clientY: 300 });
    fireEvent.mouseMove(document, { clientX: 440, clientY: 300 });
    fireEvent.mouseUp(document);
    await waitFor(() => {
      expect(parseFloat(block.style.width)).toBeLessThan(w0);
    });
    // …and the block stayed put (crop moves the frame, not the block).
    expect(block.style.left).toBe('330px');
    expect(block.style.top).toBe('200px');
  });

  it('Insert adds a block from the widget menu', async () => {
    mount();
    const before = blocks().length;
    fireEvent.click(screen.getByRole('button', { name: 'Insert', expanded: false }));
    // The family row's accessible name includes its Beta badge.
    fireEvent.mouseOver(await waitFor(() => screen.getByRole('menuitem', { name: /^Chart/ })));
    const pie = await waitFor(() => screen.getByRole('menuitem', { name: 'Pie chart' }));
    fireEvent.click(pie);
    await waitFor(() => {
      expect(blocks().length).toBe(before + 1);
      expect(
        document.querySelector('[data-canvas-sandbox] [data-element="pie-chart"]'),
      ).toBeTruthy();
    });
  });
});
