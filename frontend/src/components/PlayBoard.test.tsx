import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react';
import { PlayBoard } from './PlayBoard';

jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    analyzePosition: jest.fn().mockResolvedValue({
      bestmove: 'e7e5',
      evaluation: 0,
      mate: null,
      pv: [],
      nodes: 0,
      nps: 0,
      depth: 8,
    }),
  },
}));

test('renders setup screen initially', () => {
  const { getByText } = render(<PlayBoard />);
  expect(getByText('Start Game')).toBeInTheDocument();
  expect(getByText('Play vs Engine')).toBeInTheDocument();
});

test('Start Game transitions to active game', () => {
  const { getByText, queryByText } = render(<PlayBoard />);
  fireEvent.click(getByText('Start Game'));
  expect(queryByText('Start Game')).not.toBeInTheDocument();
  expect(getByText('New Game')).toBeInTheDocument();
});

test('Takeback button is present during active game', () => {
  const { getByText } = render(<PlayBoard />);
  fireEvent.click(getByText('Start Game'));
  expect(getByText('Takeback')).toBeInTheDocument();
});

test('New Game returns to setup screen', () => {
  const { getByText } = render(<PlayBoard />);
  fireEvent.click(getByText('Start Game'));
  fireEvent.click(getByText('New Game'));
  expect(getByText('Start Game')).toBeInTheDocument();
});

test('clicking a piece shows legal move dots', () => {
  const { getByText, container } = render(<PlayBoard />);
  fireEvent.click(getByText('Start Game'));
  const squares = container.querySelectorAll('.square');
  fireEvent.click(squares[52]); // e2 white pawn
  expect(container.querySelectorAll('.legal-dot').length).toBeGreaterThan(0);
});
