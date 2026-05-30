import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react';
import { GameViewer } from './GameViewer';

const mockGames = [
  {
    white: { username: 'hikaru', rating: 3200, result: 'draw' },
    black: { username: 'magnus', rating: 3190, result: 'draw' },
    parsed: {
      white: 'hikaru', black: 'magnus',
      result: '1/2-1/2', timeControl: '300+3', date: '2024.05.30',
      moves: ['e4', 'e5', 'Nf3', 'Nc6'],
      positions: [
        'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
        'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',
        'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
      ],
    },
  },
];

jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    getUserRecentGames: jest.fn(),
  },
}));

import api from '../services/api';

beforeEach(() => {
  (api.getUserRecentGames as jest.Mock).mockResolvedValue(mockGames);
});

test('fetches and displays games when username submitted', async () => {
  const { getByPlaceholderText, getByText } = render(<GameViewer />);
  fireEvent.change(getByPlaceholderText(/username/i), { target: { value: 'hikaru' } });
  fireEvent.click(getByText(/fetch/i));
  await waitFor(() => expect(getByText('hikaru')).toBeInTheDocument());
});

test('board updates when next button clicked', async () => {
  const { getByPlaceholderText, getByText, container } = render(<GameViewer />);
  fireEvent.change(getByPlaceholderText(/username/i), { target: { value: 'hikaru' } });
  fireEvent.click(getByText(/fetch/i));
  await waitFor(() => getByText('hikaru'));

  const before = container.querySelector('.chessboard')!.innerHTML;
  fireEvent.click(getByText('▶'));
  const after = container.querySelector('.chessboard')!.innerHTML;
  expect(after).not.toBe(before);
});

test('keyboard arrow right advances move', async () => {
  const { getByPlaceholderText, getByText, container } = render(<GameViewer />);
  fireEvent.change(getByPlaceholderText(/username/i), { target: { value: 'hikaru' } });
  fireEvent.click(getByText(/fetch/i));
  await waitFor(() => getByText('hikaru'));

  const before = container.querySelector('.chessboard')!.innerHTML;
  fireEvent.keyDown(document, { key: 'ArrowRight' });
  const after = container.querySelector('.chessboard')!.innerHTML;
  expect(after).not.toBe(before);
});

test('clicking move token jumps to that position', async () => {
  const { getByPlaceholderText, getByText, container } = render(<GameViewer />);
  fireEvent.change(getByPlaceholderText(/username/i), { target: { value: 'hikaru' } });
  fireEvent.click(getByText(/fetch/i));
  await waitFor(() => getByText('Nc6'));

  fireEvent.click(getByText('Nc6'));
  expect(container.querySelector('.move-token.current')!.textContent).toBe('Nc6');
});
