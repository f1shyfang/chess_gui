import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { Analysis } from './Analysis';
import mockApi from '../services/api';

jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    analyzePosition: jest.fn(),
  },
}));

const mockAnalysis = {
  fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
  depth: 15,
  bestmove: 'e7e5',
  evaluation: 25,
  mate: null,
  pv: ['e7e5', 'g1f3'],
  nodes: 100000,
  nps: 33000,
};

beforeEach(() => {
  (mockApi.analyzePosition as jest.Mock).mockResolvedValue(mockAnalysis);
});

const FEN = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

test('shows loading initially', () => {
  const { getByText } = render(<Analysis fen={FEN} depth={15} />);
  expect(getByText(/analyzing/i)).toBeInTheDocument();
});

test('shows SAN best move after load', async () => {
  const { findAllByText } = render(<Analysis fen={FEN} depth={15} />);
  const elements = await findAllByText('e5');
  expect(elements.length).toBeGreaterThan(0);
});

test('shows SAN PV tokens after load', async () => {
  const { findAllByText, findByText } = render(<Analysis fen={FEN} depth={15} />);
  const e5els = await findAllByText('e5');
  expect(e5els.length).toBeGreaterThan(0);
  expect(await findByText('Nf3')).toBeInTheDocument();
});

test('renders EvalBar', async () => {
  const { container } = render(<Analysis fen={FEN} depth={15} />);
  await waitFor(() => {
    expect(container.querySelector('.eval-bar')).toBeInTheDocument();
  });
});
