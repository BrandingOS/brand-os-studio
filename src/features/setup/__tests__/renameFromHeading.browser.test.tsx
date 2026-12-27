/**
 * Setup — the brand is renamed from the sidebar heading.
 *
 * The board's "Brand" section (name + slogan) was removed; the heading that
 * already shows the name is now the only place in Setup to change it.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SetupPage } from '../SetupPage';
import { mockBrand, type MockBrand } from '../data/mockBrand';

function mount(onPersist = vi.fn<(b: MockBrand) => void>()) {
  render(
    <MemoryRouter initialEntries={['/b/acme/setup']}>
      <SetupPage initialBrand={{ ...mockBrand, name: 'Acme Co' }} brandId="b1" onPersist={onPersist} />
    </MemoryRouter>,
  );
  return onPersist;
}

const heading = () => screen.getByRole('button', { name: /acme co — rename/i });
const field = () => screen.getByRole('textbox', { name: 'Brand name' }) as HTMLInputElement;

afterEach(cleanup);

describe('Setup — rename from the sidebar heading', () => {
  it('has no Brand section on the board any more', () => {
    mount();
    expect(screen.queryByText('Name · Slogan')).toBeNull();
  });

  it('saves the new name on Enter', async () => {
    const onPersist = mount();
    fireEvent.click(heading());
    fireEvent.change(field(), { target: { value: 'Acme Studio' } });
    fireEvent.keyDown(field(), { key: 'Enter' });
    await waitFor(() => expect(onPersist).toHaveBeenCalled());
    expect(onPersist.mock.calls.at(-1)![0].name).toBe('Acme Studio');
    expect(screen.getByRole('button', { name: /acme studio — rename/i })).toBeTruthy();
  });

  it('throws the edit away on Escape', async () => {
    const onPersist = mount();
    fireEvent.click(heading());
    fireEvent.change(field(), { target: { value: 'Something else' } });
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(heading()).toBeTruthy();
    await new Promise((r) => setTimeout(r, 600));
    expect(onPersist).not.toHaveBeenCalled();
  });

  it('refuses an empty name', async () => {
    const onPersist = mount();
    fireEvent.click(heading());
    fireEvent.change(field(), { target: { value: '   ' } });
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(heading()).toBeTruthy();
    await new Promise((r) => setTimeout(r, 600));
    expect(onPersist).not.toHaveBeenCalled();
  });
});
