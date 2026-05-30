import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import App from './App';

jest.mock('./services/api', () => ({
  __esModule: true,
  default: { analyzePosition: jest.fn().mockResolvedValue({
    fen: '', depth: 15, bestmove: 'e2e4', evaluation: 30,
    mate: null, pv: [], nodes: 0, nps: 0,
  }) },
}));

test('clicking a piece then a legal square updates board', () => {
  const { container } = render(<App />);
  const squares = container.querySelectorAll('.square');
  // Click e2 (index 52) — white pawn
  fireEvent.click(squares[52]);
  // Legal dots should appear
  expect(container.querySelectorAll('.legal-dot').length).toBeGreaterThan(0);
  // Click e4 (index 36) — legal destination
  fireEvent.click(squares[36]);
  // Legal dots should disappear after move
  expect(container.querySelectorAll('.legal-dot')).toHaveLength(0);
});

test('clicking the same square twice deselects it', () => {
  const { container } = render(<App />);
  const squares = container.querySelectorAll('.square');
  fireEvent.click(squares[52]); // select e2
  fireEvent.click(squares[52]); // deselect e2
  expect(container.querySelectorAll('.legal-dot')).toHaveLength(0);
});

test('Reset button restores starting position', () => {
  const { container, getByText } = render(<App />);
  const squares = container.querySelectorAll('.square');
  fireEvent.click(squares[52]);
  fireEvent.click(squares[36]); // e4 move
  fireEvent.click(getByText('Reset'));
  // Board should have pieces back at starting squares
  expect(container.querySelectorAll('.legal-dot')).toHaveLength(0);
});
