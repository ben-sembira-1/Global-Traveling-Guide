import { render, screen } from '@testing-library/react';
import { Root } from './Root.tsx';

test('without Firebase, development builds open on the fictional sample content', () => {
  render(<Root />);
  expect(screen.getByRole('heading', { name: /greatest adventures/ })).toBeInTheDocument();
  expect(screen.getByText(/fictional sample content/)).toBeInTheDocument();
  expect(screen.getAllByText('Sample Highlands').length).toBeGreaterThan(0);
});
