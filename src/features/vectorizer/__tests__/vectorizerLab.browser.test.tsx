/**
 * The lab page, pressed like a person would: add logos, wait, read the score,
 * look at it three ways, and take the SVG away.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import VectorizerLabPage from '../VectorizerLabPage';

afterEach(cleanup);

function mount() {
  return render(
    <MemoryRouter initialEntries={['/tools/vectorizer']}>
      <VectorizerLabPage />
    </MemoryRouter>,
  );
}

const matchValue = () => parseFloat(screen.getByTestId('vz-match').textContent ?? '0');

describe('Vectorizer Lab', () => {
  it('starts empty and says what to do', () => {
    mount();
    expect(screen.getByText(/drop a logo on the left/i)).toBeTruthy();
  });

  it('vectorizes the sample logos and shows a measured match', async () => {
    mount();
    fireEvent.click(screen.getAllByRole('button', { name: /add sample logos/i })[0]);
    await waitFor(() => expect(screen.getAllByRole('listitem').length).toBe(3), { timeout: 5_000 });
    await waitFor(() => expect(screen.queryByTestId('vz-match')).not.toBeNull(), { timeout: 30_000 });
    expect(matchValue()).toBeGreaterThan(97);
    expect(screen.getByText(/exact hex from the original/i)).toBeTruthy();

    // Every engine is in the table, ours first.
    const table = screen.getByRole('table');
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows[0].textContent).toMatch(/BrandingOS/);
    expect(table.textContent).toMatch(/VTracer/);
    expect(table.textContent).toMatch(/imagetracerjs/);
  }, 60_000);

  it('zoomed in, both panes show the picture at the same size', async () => {
    // With only a width set, the pane's max-height squashed the box and the
    // SVG drew itself small inside it: at 8× the two sides stopped matching.
    mount();
    fireEvent.click(screen.getAllByRole('button', { name: /add sample logos/i })[0]);
    await waitFor(() => expect(screen.queryByTestId('vz-match')).not.toBeNull(), { timeout: 30_000 });
    fireEvent.click(screen.getByRole('radio', { name: '8×' }));
    const original = screen.getByAltText('Original') as HTMLImageElement;
    const vector = screen.getByAltText('Vector result') as HTMLImageElement;
    await waitFor(() => expect(vector.getBoundingClientRect().width).toBeGreaterThan(1000));
    const a = original.getBoundingClientRect();
    const b = vector.getBoundingClientRect();
    expect(Math.round(a.width)).toBe(520 * 8);
    expect(Math.round(a.height)).toBe(200 * 8);
    expect(Math.round(b.width)).toBe(Math.round(a.width));
    expect(Math.round(b.height)).toBe(Math.round(a.height));
  }, 60_000);

  it('switches views and downloads the SVG', async () => {
    mount();
    fireEvent.click(screen.getAllByRole('button', { name: /add sample logos/i })[0]);
    await waitFor(() => expect(screen.queryByTestId('vz-match')).not.toBeNull(), { timeout: 30_000 });

    fireEvent.click(screen.getByRole('radio', { name: 'Swipe' }));
    expect(screen.getByLabelText('Swipe position')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Difference' }));
    expect(screen.getByAltText('Difference map')).toBeTruthy();

    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: /download svg/i }));
    expect(click).toHaveBeenCalledTimes(1);
    expect((click.mock.instances[0] as unknown as HTMLAnchorElement).download).toBe('sample-lockup.svg');
    click.mockRestore();
  }, 60_000);
});
