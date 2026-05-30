import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import { Chessboard } from './Chessboard';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

test('renders 64 squares', () => {
  const { container } = render(
    <Chessboard fen={START_FEN} onSquareClick={() => {}} />
  );
  expect(container.querySelectorAll('.square')).toHaveLength(64);
});

test('renders white king on e1', () => {
  const { container } = render(
    <Chessboard fen={START_FEN} onSquareClick={() => {}} />
  );
  // e1 is rank index 7 (bottom row), file index 4
  const squares = container.querySelectorAll('.square');
  const e1 = squares[60]; // rank 7 * 8 + file 4
  expect(e1.textContent).toContain('♔');
});

test('calls onSquareClick with correct square name', () => {
  const handleClick = jest.fn();
  const { container } = render(
    <Chessboard fen={START_FEN} onSquareClick={handleClick} />
  );
  fireEvent.click(container.querySelectorAll('.square')[52]); // e2
  expect(handleClick).toHaveBeenCalledWith('e2');
});

test('highlights selected square', () => {
  const { container } = render(
    <Chessboard fen={START_FEN} selectedSquare="e2" onSquareClick={() => {}} />
  );
  const squares = container.querySelectorAll('.square');
  expect(squares[52]).toHaveClass('selected');
});

test('shows legal-dot on legal squares', () => {
  const { container } = render(
    <Chessboard fen={START_FEN} legalSquares={['e3', 'e4']} onSquareClick={() => {}} />
  );
  expect(container.querySelectorAll('.legal-dot')).toHaveLength(2);
});

test('highlights last move squares', () => {
  const { container } = render(
    <Chessboard
      fen="rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
      lastMove={{ from: 'e2', to: 'e4' }}
      onSquareClick={() => {}}
    />
  );
  const squares = container.querySelectorAll('.square');
  expect(squares[52]).toHaveClass('last-move'); // e2
  expect(squares[36]).toHaveClass('last-move'); // e4
});
