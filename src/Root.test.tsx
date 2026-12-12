import { render, screen } from '@testing-library/react';
import { Root } from './Root.tsx';

test('shows the placeholder', () => {
  render(<Root />);
  expect(screen.getByRole('heading', { name: 'Global Traveling Guide' })).toBeInTheDocument();
});
