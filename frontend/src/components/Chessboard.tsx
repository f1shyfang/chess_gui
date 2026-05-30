import React from 'react';
import '../styles/Chessboard.css';

interface ChessboardProps {
  fen?: string;
  selectedSquare?: string | null;
  legalSquares?: string[];
  lastMove?: { from: string; to: string } | null;
  flipped?: boolean;
  onSquareClick: (square: string) => void;
}

const PIECES: Record<string, string> = {
  P: '♙', N: '♘', B: '♗', R: '♖', Q: '♕', K: '♔',
  p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚',
};

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function fenToBoard(fen: string): (string | null)[][] {
  return fen.split(' ')[0].split('/').map(row => {
    const cells: (string | null)[] = [];
    for (const ch of row) {
      if (/\d/.test(ch)) cells.push(...Array(parseInt(ch)).fill(null));
      else cells.push(ch);
    }
    return cells;
  });
}

function squareName(fileIdx: number, rankIdx: number, flipped: boolean): string {
  const file = flipped ? 7 - fileIdx : fileIdx;
  const rank = flipped ? rankIdx + 1 : 8 - rankIdx;
  return String.fromCharCode(97 + file) + rank;
}

export const Chessboard: React.FC<ChessboardProps> = ({
  fen = START_FEN,
  selectedSquare = null,
  legalSquares = [],
  lastMove = null,
  flipped = false,
  onSquareClick,
}) => {
  const rawBoard = fenToBoard(fen);
  const board = flipped
    ? rawBoard.slice().reverse().map(row => [...row].reverse())
    : rawBoard;

  const legalSet = new Set(legalSquares);
  const fileLabels = flipped ? 'hgfedcba' : 'abcdefgh';
  const rankLabels = flipped ? '12345678' : '87654321';

  return (
    <div className="chessboard">
      {board.map((row, rankIdx) => (
        <div key={rankIdx} className="board-row">
          {row.map((piece, fileIdx) => {
            const sq = squareName(fileIdx, rankIdx, flipped);
            const isLight = (fileIdx + rankIdx) % 2 === 0;
            const isSelected = sq === selectedSquare;
            const isLegal = legalSet.has(sq);
            const isLastMove = lastMove != null && (sq === lastMove.from || sq === lastMove.to);

            return (
              <div
                key={fileIdx}
                className={[
                  'square',
                  isLight ? 'light' : 'dark',
                  isSelected ? 'selected' : '',
                  isLastMove ? 'last-move' : '',
                ].filter(Boolean).join(' ')}
                onClick={() => onSquareClick(sq)}
              >
                <span className="coordinate">
                  {rankIdx === 7 && <span className="file">{fileLabels[fileIdx]}</span>}
                  {fileIdx === 0 && <span className="rank">{rankLabels[rankIdx]}</span>}
                </span>
                {isLegal && <div className="legal-dot" />}
                {piece && <span className="piece">{PIECES[piece]}</span>}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default Chessboard;
