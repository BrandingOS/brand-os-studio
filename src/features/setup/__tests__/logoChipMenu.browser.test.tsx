/**
 * The role chip on a logo tile ("PRIMARY", "ICON", …) opens the logo menu —
 * the same menu a right-click on the tile opens, anchored on the tile.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/shared/styles/workspace.css';
import { SetupPage } from '../SetupPage';
import { mockBrand } from '../data/mockBrand';

afterEach(cleanup);

function mount() {
  render(
    <MemoryRouter>
      <div data-workspace data-theme="dark">
        <SetupPage initialBrand={mockBrand} brandId="b1" onPersist={() => {}} />
      </div>
    </MemoryRouter>,
  );
  const tile = document.querySelector<HTMLElement>('.logos .logo-tile:not(.is-empty)')!;
  return { tile, chip: tile.querySelector<HTMLElement>('.logo-tile-name')! };
}

const menuLabels = () =>
  [...document.querySelectorAll('[role="menuitem"], .ctx-menu button, .ctx-menu [role="menuitem"]')]
    .map((e) => e.textContent?.trim())
    .filter(Boolean);

describe('Setup — logo role chip', () => {
  it('opens exactly the menu a right-click opens', async () => {
    const { tile } = mount();
    fireEvent.contextMenu(tile, { clientX: 100, clientY: 100 });
    const viaRightClick = menuLabels();
    expect(viaRightClick.length).toBeGreaterThan(0);
    fireEvent.keyDown(document, { key: 'Escape' });
    cleanup();

    const { tile: t2, chip } = mount();
    expect(getComputedStyle(chip).pointerEvents).toBe('auto');
    fireEvent.click(chip, { clientX: 100, clientY: 100 });
    expect(menuLabels()).toEqual(viaRightClick);
    // Anchored on the tile, as a right-click is.
    expect(t2.classList.contains('is-ctx-active')).toBe(true);
  });
});
