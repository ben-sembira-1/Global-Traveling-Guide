import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { SAMPLE_CONTENT } from '../content/sample.ts';
import { Atlas } from './Atlas.tsx';
import type { View } from './FilterBar.tsx';

function Harness({ initial = 'year' }: { initial?: View }) {
  const [view, setView] = useState<View>(initial);
  return <Atlas content={SAMPLE_CONTENT} sheets={null} view={view} onView={setView} />;
}

test('tabs switch between the year and the ranked list', async () => {
  render(<Harness />);
  expect(screen.getByRole('tab', { name: 'The adventure year' })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('heading', { name: 'January' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('tab', { name: 'Every place, ranked' }));
  expect(screen.getByRole('tabpanel', { name: 'Every place, ranked' })).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'January' })).not.toBeInTheDocument();
});

test('the month filter lists what is in season', async () => {
  render(<Harness />);
  await userEvent.selectOptions(screen.getByLabelText('Month'), '7');
  expect(screen.getByRole('heading', { name: 'In season in July' })).toBeInTheDocument();
  expect(screen.getByText('3 places · 4 trips')).toBeInTheDocument();
});

test('focusing a season puts its attractions first and greys out the rest', async () => {
  render(<Harness initial="ranked" />);
  const row = screen.getAllByRole('article')[0];
  if (row === undefined) throw new Error('no row');
  const seasons = within(row).getByRole('group', { name: /Seasons in Sample Highlands/ });
  await userEvent.click(within(seasons).getAllByRole('button')[2] ?? seasons);
  const cards = within(within(row).getByLabelText('Things to see and do in Sample Highlands')).getAllByRole(
    'link',
  );
  expect(cards.map((c) => c.querySelector('.name')?.textContent)).toEqual([
    'Old harbour town',
    'Coral atoll',
    'Reef snorkelling',
    'Great plains crossing',
    'Sunrise balloon',
    'Crater rim walk',
    'Summit night',
  ]);
  expect(cards[0]).not.toHaveClass('dim');
  expect(cards[3]).toHaveClass('dim');
});

test('opening a row shows its trips with prices', async () => {
  render(<Harness initial="ranked" />);
  const row = screen.getAllByRole('article')[0];
  if (row === undefined) throw new Error('no row');
  await userEvent.click(within(row).getAllByRole('button')[0] ?? row);
  expect(within(row).getAllByText('Luxury').length).toBe(3);
  expect(within(row).getByText('$16k')).toBeInTheDocument();
});
